const mongoose = require('mongoose');

const REPORT_REASONS = [
    "Expired or Spoiled Item",
    "Misleading Quantity or Description",
    "Unsafe Packaging / Hygiene Concern",
    "Duplicate or Spam Listing",
    "Unresponsive Donor Location",
    "Other Safety Issue",
    "Other"
];

const reportSchema = new mongoose.Schema({
    resourceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "resources",
        required: [true, "Resource Id Is Required"]
    },
    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: [true, "Reported By Is Required"]
    },
    reason: {
        type: String,
        required: [true, "Report Reason Is Required"],
        enum: {
            values: REPORT_REASONS,
            message: "Invalid Report Reason"
        },
        trim: true
    },
    description: {
        type: String,
        default: "",
        trim: true,
        maxlength: [1000, "Description Cannot Exceed 1000 Characters"]
    },
    status: {
        type: String,
        enum: ["Pending", "Reviewed", "Resolved", "Rejected"],
        default: "Pending"
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        default: null
    },
    resolutionNotes: {
        type: String,
        default: "",
        trim: true,
        maxlength: [1000, "Resolution Notes Cannot Exceed 1000 Characters"]
    },
    reviewedAt: {
        type: Date,
        default: null
    },
    resolvedAt: {
        type: Date,
        default: null
    }
}, { timestamps: true });

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ resourceId: 1, reportedBy: 1 });

const reportModel = mongoose.model("reports", reportSchema);
module.exports = reportModel;
