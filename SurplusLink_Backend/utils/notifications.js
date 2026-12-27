const notificationModel = require('../models/notificationSchema');
const notificationOutboxModel = require('../models/notificationOutboxSchema');
const userModel = require('../models/userSchema');
const { getIO } = require('../config/socket');
const logger = require('./logger');

async function enqueueNotification(payload, errorMessage = '') {
    try {
        await notificationOutboxModel.create({
            recipientIds: payload.recipientIds,
            type: payload.type,
            title: payload.title,
            message: payload.message,
            relatedResourceId: payload.relatedResourceId || null,
            relatedRequestId: payload.relatedRequestId || null,
            status: 'pending',
            attempts: 1,
            nextRetryAt: new Date(Date.now() + 30 * 1000),
            lastError: String(errorMessage || '').slice(0, 500)
        });
        return true;
    } catch (outboxErr) {
        logger.error('Failed to persist notification outbox entry', { error: outboxErr.message });
        return false;
    }
}

async function emitSocketNotifications(created) {
    const io = getIO();
    if (!io || !Array.isArray(created)) return;
    for (const notif of created) {
        try {
            io.to(`user:${notif.recipientId.toString()}`).emit('notification:new', notif);
        } catch (emitErr) {
            logger.warn('Socket notification emit failed', { error: emitErr.message });
        }
    }
}

async function notifyUsers({
    recipientIds = [],
    type,
    title,
    message,
    relatedResourceId = null,
    relatedRequestId = null
}) {
    const uniqueIds = [...new Set(recipientIds.filter(Boolean).map((id) => id.toString()))];
    if (uniqueIds.length === 0) return { delivered: true, queued: false, notifications: [] };

    const docs = uniqueIds.map((recipientId) => ({
        recipientId,
        type,
        title,
        message,
        relatedResourceId,
        relatedRequestId
    }));

    try {
        const created = await notificationModel.insertMany(docs);
        await emitSocketNotifications(created);
        return { delivered: true, queued: false, notifications: created };
    } catch (err) {
        logger.error('Notification delivery failed; queuing in outbox', {
            type,
            error: err.message
        });
        const queued = await enqueueNotification(
            { recipientIds: uniqueIds, type, title, message, relatedResourceId, relatedRequestId },
            err.message
        );
        return { delivered: false, queued, notifications: [], error: err.message };
    }
}

async function notifyAdmins({
    type = 'ADMIN_ALERT',
    title,
    message,
    relatedResourceId = null,
    relatedRequestId = null
}) {
    try {
        const admins = await userModel.find({ role: 'Admin', isActive: true }).select('_id').lean();
        if (admins.length === 0) return { delivered: true, queued: false, notifications: [] };
        return await notifyUsers({
            recipientIds: admins.map((a) => a._id),
            type,
            title,
            message,
            relatedResourceId,
            relatedRequestId
        });
    } catch (err) {
        logger.error('notifyAdmins lookup failed', { type, error: err.message });
        return { delivered: false, queued: false, notifications: [], error: err.message };
    }
}

const LEASE_TIMEOUT_MS = 2 * 60 * 1000;
let outboxRunning = false;

async function claimNextOutboxEntry(workerId) {
    const now = new Date();
    const staleBefore = new Date(now.getTime() - LEASE_TIMEOUT_MS);

    return notificationOutboxModel.findOneAndUpdate(
        {
            $or: [
                { status: 'pending', nextRetryAt: { $lte: now } },
                { status: 'processing', lockedAt: { $lte: staleBefore } }
            ]
        },
        {
            $set: {
                status: 'processing',
                lockedAt: now,
                lockedBy: workerId
            }
        },
        {
            sort: { nextRetryAt: 1 },
            returnDocument: 'after'
        }
    );
}

async function processNotificationOutbox(limit = 25) {
    if (outboxRunning) return { processed: 0, sent: 0, failed: 0 };
    outboxRunning = true;
    const workerId = `${process.pid}-${Date.now()}`;
    let processed = 0;
    let sent = 0;
    let failed = 0;

    try {
        while (processed < limit) {
            const entry = await claimNextOutboxEntry(workerId);
            if (!entry) break;
            processed += 1;

            const docs = entry.recipientIds.map((recipientId) => ({
                recipientId,
                type: entry.type,
                title: entry.title,
                message: entry.message,
                relatedResourceId: entry.relatedResourceId,
                relatedRequestId: entry.relatedRequestId
            }));

            try {
                const created = await notificationModel.insertMany(docs);
                await emitSocketNotifications(created);
                await notificationOutboxModel.findByIdAndUpdate(entry._id, {
                    $set: {
                        status: 'sent',
                        sentAt: new Date(),
                        lastError: '',
                        lockedAt: null,
                        lockedBy: null
                    }
                });
                sent += 1;
            } catch (err) {
                const nextAttempts = (entry.attempts || 0) + 1;
                const isExhausted = nextAttempts >= (entry.maxAttempts || 5);
                const backoffMs = Math.min(30 * 60 * 1000, 30 * 1000 * (2 ** (nextAttempts - 1)));
                await notificationOutboxModel.findByIdAndUpdate(entry._id, {
                    $set: {
                        status: isExhausted ? 'failed' : 'pending',
                        attempts: nextAttempts,
                        lastError: String(err.message || '').slice(0, 500),
                        nextRetryAt: isExhausted ? entry.nextRetryAt : new Date(Date.now() + backoffMs),
                        lockedAt: null,
                        lockedBy: null
                    }
                });
                failed += 1;
            }
        }

        return { processed, sent, failed };
    } finally {
        outboxRunning = false;
    }
}

module.exports = {
    notifyUsers,
    notifyAdmins,
    processNotificationOutbox
};
