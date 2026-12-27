const mongoose = require('mongoose');
const notificationModel = require('../models/notificationSchema');

const getMyNotifications = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
        const filter = { recipientId: req.user._id };

        if (req.query.unreadOnly === 'true') {
            filter.isRead = false;
        }
        if (req.query.since) {
            const sinceDate = new Date(req.query.since);
            if (!Number.isNaN(sinceDate.getTime())) {
                filter.createdAt = { $gt: sinceDate };
            }
        }

        const [notifications, total, unreadCount] = await Promise.all([
            notificationModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            notificationModel.countDocuments(filter),
            notificationModel.countDocuments({ recipientId: req.user._id, isRead: false })
        ]);

        return res.status(200).send({
            data: notifications,
            unreadCount,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1
            }
        });
    } catch (err) {
        console.error("GetNotifications Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const markNotificationRead = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Notification Id" });
        }

        const updated = await notificationModel.findOneAndUpdate(
            { _id: id, recipientId: req.user._id },
            { isRead: true, readAt: new Date() },
            { returnDocument: 'after' }
        );

        if (!updated) {
            return res.status(404).send({ "message": "Notification Not Found" });
        }

        return res.status(200).send({ "message": "Notification Marked As Read", "data": updated });
    } catch (err) {
        console.error("MarkNotificationRead Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const markAllNotificationsRead = async (req, res) => {
    try {
        await notificationModel.updateMany(
            { recipientId: req.user._id, isRead: false },
            { isRead: true, readAt: new Date() }
        );
        return res.status(200).send({ "message": "All Notifications Marked As Read" });
    } catch (err) {
        console.error("MarkAllRead Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = {
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead
};
