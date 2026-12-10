const mongoose = require('mongoose');
const resourceModel = require('../models/resourceSchema');

const Resource = async (req, res) => {
    try {
        let data;
        if (req.user.role === "Admin") {
            data = await resourceModel.find().populate("donorId", "name email phone city");
        }
        else {
            data = await resourceModel.find({ verificationStatus: "Verified", isActive: true, status: "Available" }).populate("donorId", "name email phone city");
        }
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const addResource = async (req, res) => {
    let userData = { ...req.body };
    try {
        if (!req.user.isVerified) {
            return res.status(403).send({ "message": "Donor Account Not Verified" });
        }
        userData.donorId = req.user._id;
        delete userData.status;
        delete userData.verificationStatus;
        delete userData.isActive;
        let data = await resourceModel.create(userData);
        res.status(201).send({ "message": "Resource Added Successfully" });
    }
    catch (err) {
        console.log(err);
        if (err.name === "ValidationError") {
            return res.status(400).send({ "message": err.message });
        }
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const donorResource = async (req, res) => {
    let id = req.params.donorId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Donor Id" });
        }
        if (req.user.role === "Donor" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        let data = await resourceModel.find({ donorId: id }).populate("donorId", "name email phone city");
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getResource = async (req, res) => {
    let id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        let data = await resourceModel.findById(id).populate("donorId", "name email phone city");
        if (!data) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        let ownerId = data.donorId ? data.donorId._id.toString() : "";
        if (req.user.role !== "Admin" && req.user._id.toString() !== ownerId && data.verificationStatus !== "Verified") {
            return res.status(403).send({ "message": "Access Denied" });
        }
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateResource = async (req, res) => {
    let userData = { ...req.body };
    let id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        let resource = await resourceModel.findById(id);
        if (!resource) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        if (resource.donorId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (resource.status !== "Available") {
            return res.status(400).send({ "message": "Only Available Resources Can Be Updated" });
        }
        delete userData._id;
        delete userData.donorId;
        delete userData.status;
        delete userData.verificationStatus;
        delete userData.isActive;
        delete userData.createdAt;
        delete userData.updatedAt;
        let data = await resourceModel.findByIdAndUpdate(id, userData, { new: true, runValidators: true });
        res.status(200).send({ "message": "Field Updated Successfully", "data": data });
    }
    catch (err) {
        console.log(err);
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).send({ "message": err.message });
        }
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const deleteResource = async (req, res) => {
    let id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        let resource = await resourceModel.findById(id);
        if (!resource) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        if (req.user.role === "Donor" && resource.donorId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (resource.status === "Reserved") {
            return res.status(400).send({ "message": "Reserved Resource Cannot Be Deleted" });
        }
        await resourceModel.findByIdAndDelete(id);
        res.status(200).send({ "message": "Resource is Deleted" });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const verifyResource = async (req, res) => {
    let id = req.params.id;
    let status = req.body.verificationStatus;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        if (!["Verified", "Rejected"].includes(status)) {
            return res.status(400).send({ "message": "Invalid Verification Status" });
        }
        let data = await resourceModel.findByIdAndUpdate(id, { verificationStatus: status }, { new: true, runValidators: true });
        if (!data) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        res.status(200).send({ "message": "Resource Verification Updated" });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = { Resource, addResource, donorResource, getResource, updateResource, deleteResource, verifyResource };
