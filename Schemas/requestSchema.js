
const mongoose = require('mongoose')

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
        enum: ["Pending", "Accepted", "Rejected", "Completed", "Cancelled"],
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
    }
}, { timestamps: true })

let requestModel = mongoose.model("requests", requestSchema)

module.exports = requestModel
