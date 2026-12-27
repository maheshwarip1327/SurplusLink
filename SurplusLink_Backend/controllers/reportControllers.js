const mongoose = require('mongoose');
const reportModel = require('../models/reportSchema');
const resourceModel = require('../models/resourceSchema');
const { notifyAdmins, notifyUsers } = require('../utils/notifications');
const { recordAuditLog } = require('../utils/auditLog');

const ALLOWED_TRANSITIONS = {
    Pending: ["Reviewed", "Resolved", "Rejected"],
    Reviewed: ["Resolved", "Rejected"],
    Resolved: [],
    Rejected: []
};

const createReport = async (req, res) => {
    const reportData = req.body || {};
    try {
        const resourceId = reportData.resourceId;
        if (!mongoose.isValidObjectId(resourceId)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        const resource = await resourceModel.findById(resourceId);
        if (!resource) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        if (resource.donorId.toString() === req.user._id.toString()) {
            return res.status(400).send({ "message": "Cannot Report Your Own Resource" });
        }
        const existing = await reportModel.findOne({ resourceId: resourceId, reportedBy: req.user._id, status: "Pending" });
        if (existing) {
            return res.status(400).send({ "message": "You Have Already Reported This Resource" });
        }
        const created = await reportModel.create({
            resourceId: resourceId,
            reportedBy: req.user._id,
            reason: reportData.reason,
            description: reportData.description || ""
        });

        await notifyAdmins({
            type: 'ADMIN_ALERT',
            title: 'New Resource Safety Report',
            message: `${req.user.name} reported "${resource.title}" (${reportData.reason}).`,
            relatedResourceId: resource._id
        });

        return res.status(201).send({ "message": "Resource Reported Successfully", "data": created });
    }
    catch (err) {
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).send({ "message": err.message });
        }
        console.error("CreateReport Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getReports = async (req, res) => {
    try {
        const { status, resourceId, page, limit } = req.query;
        const filter = {};
        if (status && ["Pending", "Reviewed", "Resolved", "Rejected"].includes(status)) {
            filter.status = status;
        }
        if (resourceId && mongoose.isValidObjectId(resourceId)) {
            filter.resourceId = resourceId;
        }

        const hasPagination = page !== undefined || limit !== undefined;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        if (hasPagination) {
            const [data, total] = await Promise.all([
                reportModel
                    .find(filter)
                    .populate("resourceId")
                    .populate("reportedBy", "name email phone city")
                    .populate("reviewedBy", "name email")
                    .sort({ createdAt: -1 })
                    .skip((pageNum - 1) * limitNum)
                    .limit(limitNum),
                reportModel.countDocuments(filter)
            ]);
            return res.status(200).send({
                data,
                pagination: {
                    total,
                    page: pageNum,
                    limit: limitNum,
                    totalPages: Math.ceil(total / limitNum) || 1
                }
            });
        }

        const data = await reportModel
            .find(filter)
            .populate("resourceId")
            .populate("reportedBy", "name email phone city")
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 });
        return res.status(200).send(data);
    }
    catch (err) {
        console.error("GetReports Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateReport = async (req, res) => {
    const id = req.params.id;
    const { status, resolutionNotes } = req.body || {};
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Report Id" });
        }
        if (!["Reviewed", "Resolved", "Rejected"].includes(status)) {
            return res.status(400).send({ "message": "Invalid Report Status" });
        }

        const existing = await reportModel.findById(id).populate("resourceId", "title");
        if (!existing) {
            return res.status(404).send({ "message": "Report Not Found" });
        }

        const allowedNext = ALLOWED_TRANSITIONS[existing.status] || [];
        if (!allowedNext.includes(status)) {
            return res.status(400).send({
                "message": `Invalid Report Transition From ${existing.status} To ${status}`
            });
        }

        const now = new Date();
        const updates = {
            status,
            reviewedBy: req.user._id,
            reviewedAt: existing.reviewedAt || now
        };
        if (resolutionNotes !== undefined) {
            updates.resolutionNotes = String(resolutionNotes).trim();
        }
        if (status === "Resolved" || status === "Rejected") {
            updates.resolvedAt = now;
        }

        const data = await reportModel.findByIdAndUpdate(id, updates, { returnDocument: 'after', runValidators: true });

        await recordAuditLog({
            adminId: req.user._id,
            action: `REPORT_${status.toUpperCase()}`,
            targetEntity: "Report",
            targetId: existing._id,
            previousValue: { status: existing.status },
            newValue: { status, resolutionNotes: updates.resolutionNotes || "" }
        });

        if (status === "Resolved" || status === "Rejected") {
            await notifyUsers({
                recipientIds: [existing.reportedBy],
                type: 'REPORT_UPDATE',
                title: `Report ${status}`,
                message: `Your report on "${existing.resourceId?.title || 'a resource'}" was marked ${status}.${updates.resolutionNotes ? ` Note: ${updates.resolutionNotes}` : ''}`,
                relatedResourceId: existing.resourceId?._id || existing.resourceId
            });
        }

        return res.status(200).send({ "message": "Report Status Updated", "data": data });
    }
    catch (err) {
        console.error("UpdateReport Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = { createReport, getReports, updateReport };
