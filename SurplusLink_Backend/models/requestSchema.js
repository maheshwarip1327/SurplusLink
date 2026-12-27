const mongoose = require('mongoose');

const statusHistoryEntrySchema = new mongoose.Schema({
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null },
    role: { type: String, default: "System" },
    note: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now }
}, { _id: false });

const volunteerHistoryEntrySchema = new mongoose.Schema({
    volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null },
    assignedAt: { type: Date, default: Date.now },
    unassignedAt: { type: Date, default: null },
    reason: { type: String, default: "" }
}, { _id: false });

const requestSchema = new mongoose.Schema({
    resourceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "resources",
        required: [true, "Resource Id Is Required"]
    },
    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: [true, "Receiver Id Is Required"]
    },
    donorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: [true, "Donor Id Is Required"]
    },
    requestedQuantity: {
        type: Number,
        required: [true, "Requested Quantity Is Required"],
        min: [1, "Requested Quantity Must Be At Least 1"]
    },
    message: {
        type: String,
        trim: true,
        default: ""
    },
    status: {
        type: String,
        enum: [
            "Pending",
            "Accepted",
            "Volunteer Assigned",
            "Picked Up",
            "Delivered",
            "Rejected",
            "Completed",
            "Cancelled",
            "Expired"
        ],
        default: "Pending"
    },
    volunteerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        default: null
    },
    pickupStatus: {
        type: String,
        enum: ["Pending", "Picked Up"],
        default: "Pending"
    },
    deliveryStatus: {
        type: String,
        enum: ["Pending", "Delivered"],
        default: "Pending"
    },
    statusHistory: {
        type: [statusHistoryEntrySchema],
        default: []
    },
    volunteerHistory: {
        type: [volunteerHistoryEntrySchema],
        default: []
    },
    acceptedAt: { type: Date, default: null },
    assignedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    expiredAt: { type: Date, default: null },
    tracking: {
        isActive: { type: Boolean, default: false },
        latitude: { type: Number, default: null },
        longitude: { type: Number, default: null },
        lastUpdatedAt: { type: Date, default: null },
        distanceKm: { type: Number, default: null },
        etaMinutes: { type: Number, default: null }
    }
}, { timestamps: true });

requestSchema.index({ donorId: 1, status: 1, createdAt: -1 });
requestSchema.index({ receiverId: 1, status: 1, createdAt: -1 });
requestSchema.index({ volunteerId: 1, status: 1 });
requestSchema.index(
    { resourceId: 1, receiverId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: { $in: ["Pending", "Accepted", "Volunteer Assigned", "Picked Up"] }
        }
    }
);

const requestModel = mongoose.model("requests", requestSchema);
module.exports = requestModel;
