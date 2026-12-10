const mongoose = require('mongoose');
const reportModel = require('../models/reportSchema');
const resourceModel = require('../models/resourceSchema');

const createReport = async (req, res) => {
    let reportData = req.body;
    try {
        let resourceId = reportData.resourceId;
        if (!mongoose.isValidObjectId(resourceId)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        let resource = await resourceModel.findById(resourceId);
        if (!resource) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        let existing = await reportModel.findOne({ resourceId: resourceId, reportedBy: req.user._id, status: "Pending" });
        if (existing) {
            return res.status(400).send({ "message": "You Have Already Reported This Resource" });
        }
        let data = await reportModel.create({
            resourceId: resourceId,
            reportedBy: req.user._id,
            reason: reportData.reason,
            description: reportData.description || ""
        });
        res.status(201).send({ "message": "Resource Reported Successfully" });
    }
    catch (err) {
        console.log(err);
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).send({ "message": err.message });
        }
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getReports = async (req, res) => {
    try {
        let data = await reportModel.find().populate("resourceId").populate("reportedBy", "name email phone city");
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateReport = async (req, res) => {
    let id = req.params.id;
    let status = req.body.status;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Report Id" });
        }
        if (!["Reviewed", "Resolved", "Rejected"].includes(status)) {
            return res.status(400).send({ "message": "Invalid Report Status" });
        }
        let data = await reportModel.findByIdAndUpdate(id, { status: status }, { new: true, runValidators: true });
        if (!data) {
            return res.status(404).send({ "message": "Report Not Found" });
        }
        res.status(200).send({ "message": "Report Status Updated" });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = { createReport, getReports, updateReport };
