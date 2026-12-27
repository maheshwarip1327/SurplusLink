const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    action: {
        type: String,
        required: true,
        trim: true
    },
    targetEntity: {
        type: String,
        enum: ["User", "Resource", "Request", "Report"],
        required: true
    },
    targetId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    previousValue: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    newValue: {
        type: mongoose.Schema.Types.Mixed,
        default: null
    },
    note: {
        type: String,
        default: "",
        trim: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, { timestamps: false });

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ adminId: 1, timestamp: -1 });
auditLogSchema.index({ targetEntity: 1, targetId: 1 });

const auditLogModel = mongoose.model("audit_logs", auditLogSchema);
module.exports = auditLogModel;
