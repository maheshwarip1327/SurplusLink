const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    recipientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    type: {
        type: String,
        enum: [
            "NEW_REQUEST",
            "REQUEST_ACCEPTED",
            "REQUEST_REJECTED",
            "REQUEST_CANCELLED",
            "VOLUNTEER_ASSIGNED",
            "PICKUP_COMPLETED",
            "DELIVERY_COMPLETED",
            "RESOURCE_VERIFICATION",
            "RESOURCE_EXPIRED",
            "REPORT_UPDATE",
            "ADMIN_ALERT",
            "MATCH_SUGGESTION"
        ],
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    message: {
        type: String,
        required: true,
        trim: true
    },
    relatedResourceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "resources",
        default: null
    },
    relatedRequestId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "requests",
        default: null
    },
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: {
        type: Date,
        default: null
    }
}, { timestamps: true });

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

const notificationModel = mongoose.model("notifications", notificationSchema);
module.exports = notificationModel;
