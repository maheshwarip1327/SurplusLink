const mongoose = require('mongoose');

const notificationOutboxSchema = new mongoose.Schema({
    recipientIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    }],
    type: {
        type: String,
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    relatedResourceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'resources',
        default: null
    },
    relatedRequestId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'requests',
        default: null
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'sent', 'failed'],
        default: 'pending'
    },
    lockedAt: {
        type: Date,
        default: null
    },
    lockedBy: {
        type: String,
        default: null
    },
    attempts: {
        type: Number,
        default: 0
    },
    maxAttempts: {
        type: Number,
        default: 5
    },
    nextRetryAt: {
        type: Date,
        default: Date.now
    },
    lastError: {
        type: String,
        default: ''
    },
    sentAt: {
        type: Date,
        default: null
    }
}, { timestamps: true });

notificationOutboxSchema.index({ status: 1, nextRetryAt: 1 });
notificationOutboxSchema.index({ status: 1, lockedAt: 1 });

module.exports = mongoose.model('notification_outbox', notificationOutboxSchema);
