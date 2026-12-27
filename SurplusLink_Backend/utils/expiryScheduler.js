const resourceModel = require('../models/resourceSchema');
const requestModel = require('../models/requestSchema');
const userModel = require('../models/userSchema');
const { notifyUsers, processNotificationOutbox } = require('./notifications');
const { revokeTrackingRoomAccess } = require('../config/socket');
const logger = require('./logger');

let timer = null;
let isRunning = false;

async function reconcileExpiredResourceInventory(resourceId) {
    const resDoc = await resourceModel.findById(resourceId);
    if (!resDoc || resDoc.status !== 'Expired') return null;

    // Only Picked Up requests legitimately remain reserved on an expired resource
    const [inTransitAgg, deliveredAgg] = await Promise.all([
        requestModel.aggregate([
            { $match: { resourceId: resDoc._id, status: 'Picked Up' } },
            { $group: { _id: null, qty: { $sum: '$requestedQuantity' } } }
        ]),
        requestModel.aggregate([
            { $match: { resourceId: resDoc._id, status: 'Delivered' } },
            { $group: { _id: null, qty: { $sum: '$requestedQuantity' } } }
        ])
    ]);

    const expectedReserved = inTransitAgg[0]?.qty || 0;
    const deliveredQty = deliveredAgg[0]?.qty || 0;
    const totalQty = typeof resDoc.totalQuantity === 'number'
        ? resDoc.totalQuantity
        : (resDoc.availableQuantity || 0) + (resDoc.reservedQuantity || 0) + (resDoc.expiredQuantity || 0) + deliveredQty;
    const expectedExpired = Math.max(0, totalQty - deliveredQty - expectedReserved);

    const needsUpdate =
        resDoc.availableQuantity !== 0 ||
        resDoc.quantity !== 0 ||
        resDoc.reservedQuantity !== expectedReserved ||
        resDoc.expiredQuantity !== expectedExpired;

    if (!needsUpdate) return resDoc;

    logger.warn('Reconciling expired resource inventory', {
        resourceId: resDoc._id.toString(),
        previous: {
            availableQuantity: resDoc.availableQuantity,
            reservedQuantity: resDoc.reservedQuantity,
            expiredQuantity: resDoc.expiredQuantity
        },
        reconciled: {
            availableQuantity: 0,
            reservedQuantity: expectedReserved,
            expiredQuantity: expectedExpired
        }
    });

    return resourceModel.findByIdAndUpdate(
        resDoc._id,
        {
            $set: {
                availableQuantity: 0,
                quantity: 0,
                reservedQuantity: expectedReserved,
                expiredQuantity: expectedExpired
            }
        },
        { returnDocument: 'after' }
    );
}

async function expireRequestsForResource(expiredRes, now) {
    // Expire Pending, Accepted, and Volunteer Assigned requests (do not drop already Picked Up in-transit deliveries)
    const affectedReqs = await requestModel.find({
        resourceId: expiredRes._id,
        status: { $in: ["Pending", "Accepted", "Volunteer Assigned"] }
    }).select("_id receiverId volunteerId status requestedQuantity");

    let restoredQty = 0;
    const volunteerIdsToSync = new Set();
    const notifyRecipients = new Set([expiredRes.donorId.toString()]);

    for (const reqDoc of affectedReqs) {
        if (["Accepted", "Volunteer Assigned"].includes(reqDoc.status)) {
            restoredQty += reqDoc.requestedQuantity || 0;
        }
        if (reqDoc.volunteerId) {
            volunteerIdsToSync.add(reqDoc.volunteerId.toString());
            notifyRecipients.add(reqDoc.volunteerId.toString());
        }
        notifyRecipients.add(reqDoc.receiverId.toString());
        revokeTrackingRoomAccess(reqDoc._id);
    }

    if (affectedReqs.length > 0) {
        await requestModel.updateMany(
            { _id: { $in: affectedReqs.map((r) => r._id) }, status: { $in: ["Pending", "Accepted", "Volunteer Assigned"] } },
            {
                $set: { status: "Expired", expiredAt: now, "tracking.isActive": false },
                $push: {
                    statusHistory: {
                        status: "Expired",
                        changedBy: null,
                        role: "System",
                        note: "Resource expired before pickup"
                    }
                }
            }
        );
    }

    // Separate expired stock strictly into expiredQuantity; never keep expired stock in availableQuantity
    const unreservedLeftover = typeof expiredRes.availableQuantity === 'number'
        ? expiredRes.availableQuantity
        : (expiredRes.quantity || 0);
    const totalToExpire = Math.max(0, unreservedLeftover + restoredQty);

    if (restoredQty > 0) {
        const updatedInv = await resourceModel.findOneAndUpdate(
            { _id: expiredRes._id, reservedQuantity: { $gte: restoredQty } },
            {
                $inc: {
                    reservedQuantity: -restoredQty,
                    expiredQuantity: totalToExpire
                },
                $set: {
                    availableQuantity: 0,
                    quantity: 0
                }
            },
            { returnDocument: 'after' }
        );

        if (!updatedInv) {
            logger.warn('Reserved stock restoration mismatch on expired resource; triggering reconciliation', {
                resourceId: expiredRes._id.toString(),
                restoredQty
            });
            await reconcileExpiredResourceInventory(expiredRes._id);
        }
    } else if (unreservedLeftover > 0) {
        await resourceModel.findOneAndUpdate(
            { _id: expiredRes._id },
            {
                $inc: { expiredQuantity: unreservedLeftover },
                $set: { availableQuantity: 0, quantity: 0 }
            }
        );
    }

    for (const volId of volunteerIdsToSync) {
        const activeCount = await requestModel.countDocuments({
            volunteerId: volId,
            status: { $in: ["Volunteer Assigned", "Picked Up"] }
        });
        await userModel.findByIdAndUpdate(volId, { activeAssignmentsCount: activeCount });
    }

    try {
        await notifyUsers({
            recipientIds: Array.from(notifyRecipients),
            type: 'RESOURCE_EXPIRED',
            title: 'Surplus Listing Expired',
            message: `"${expiredRes.title}" has reached its expiry date and is now marked Expired.`,
            relatedResourceId: expiredRes._id
        });
    } catch (notifyErr) {
        logger.error('Failed to dispatch expiry notifications', { error: notifyErr.message });
    }
    return affectedReqs.length;
}

async function processExpiredResources() {
    if (isRunning) {
        return 0;
    }
    isRunning = true;
    const now = new Date();
    let processedCount = 0;

    try {
        // 1. Mark newly expired resources and cascade to non-picked-up requests + move stock into expiredQuantity
        // eslint-disable-next-line no-constant-condition
        while (true) {
            const expiredRes = await resourceModel.findOneAndUpdate(
                {
                    expiryDate: { $ne: null, $lte: now },
                    status: { $in: ["Available", "Reserved"] },
                    isArchived: { $ne: true }
                },
                {
                    $set: { status: "Expired" }
                },
                { returnDocument: 'after' }
            );

            if (!expiredRes) break;
            processedCount += 1;

            await expireRequestsForResource(expiredRes, now);
        }

        // 2. Recovery sweep: clean up orphaned Pending/Accepted/Volunteer Assigned requests on already-Expired resources
        const orphanedResourceIds = await requestModel.distinct('resourceId', {
            status: { $in: ["Pending", "Accepted", "Volunteer Assigned"] }
        });
        if (orphanedResourceIds.length > 0) {
            const alreadyExpired = await resourceModel.find({
                _id: { $in: orphanedResourceIds },
                status: "Expired"
            }).select("_id donorId title availableQuantity quantity reservedQuantity expiredQuantity totalQuantity");
            for (const expRes of alreadyExpired) {
                await expireRequestsForResource(expRes, now);
            }
        }

        // 3. Reconcile any expired resource that still has non-zero availableQuantity
        const inconsistentExpired = await resourceModel.find({
            status: 'Expired',
            $or: [{ availableQuantity: { $gt: 0 } }, { quantity: { $gt: 0 } }]
        }).select('_id').limit(25);
        for (const doc of inconsistentExpired) {
            await reconcileExpiredResourceInventory(doc._id);
        }

        if (processedCount > 0) {
            logger.info('Processed expired resources', { count: processedCount });
        }
        return processedCount;
    } finally {
        isRunning = false;
    }
}

function startExpiryScheduler(intervalMs = 60 * 1000) {
    if (timer) return timer;
    timer = setInterval(() => {
        processExpiredResources().catch((err) => {
            logger.error('Expiry scheduler run failed', { error: err.message });
        });
        processNotificationOutbox().catch((err) => {
            logger.error('Notification outbox retry failed', { error: err.message });
        });
    }, intervalMs);
    if (typeof timer.unref === 'function') {
        timer.unref();
    }
    return timer;
}

function stopExpiryScheduler() {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
}

module.exports = {
    processExpiredResources,
    reconcileExpiredResourceInventory,
    startExpiryScheduler,
    stopExpiryScheduler
};
