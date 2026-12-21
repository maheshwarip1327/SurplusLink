const mongoose = require('mongoose');
const requestModel = require('../models/requestSchema');
const resourceModel = require('../models/resourceSchema');
const userModel = require('../models/userSchema');

const createRequest = async (req, res) => {
    let reqData = req.body;
    try {
        let resourceId = reqData.resourceId;
        let requestedQuantity = Number(reqData.requestedQuantity);
        if (!mongoose.isValidObjectId(resourceId)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        let resource = await resourceModel.findById(resourceId);
        if (!resource || resource.verificationStatus !== "Verified" || !resource.isActive || resource.status !== "Available") {
            return res.status(404).send({ "message": "Resource Not Available" });
        }
        if (!Number.isFinite(requestedQuantity) || requestedQuantity < 1) {
            return res.status(400).send({ "message": "Invalid Requested Quantity" });
        }
        if (requestedQuantity > resource.quantity) {
            return res.status(400).send({ "message": "Requested Quantity Exceeds Available Quantity" });
        }
        let existing = await requestModel.findOne({ resourceId: resourceId, receiverId: req.user._id, status: { $in: ["Pending", "Accepted"] } });
        if (existing) {
            return res.status(400).send({ "message": "You Have Already Requested This Resource" });
        }
        let data = await requestModel.create({
            resourceId: resourceId,
            requestedQuantity: requestedQuantity,
            message: reqData.message || "",
            receiverId: req.user._id,
            donorId: resource.donorId
        });
        res.status(201).send({ "message": "Request Sent Successfully" });
    }
    catch (err) {
        console.log(err);
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).send({ "message": err.message });
        }
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Request = async (req, res) => {
    let id = req.params.donorId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Donor Id" });
        }
        if (req.user.role === "Donor" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        let data = await requestModel.find({ donorId: id }).populate("resourceId").populate("receiverId", "name email phone city");
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const receiverRequest = async (req, res) => {
    let id = req.params.receiverId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Receiver Id" });
        }
        if (req.user.role === "Receiver" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        let data = await requestModel.find({ receiverId: id }).populate("resourceId").populate("donorId", "name email phone city");
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateRequest = async (req, res) => {
    let id = req.params.id;
    let status = req.params.status;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        if (!["Accepted", "Rejected"].includes(status)) {
            return res.status(400).send({ "message": "Invalid Request Status" });
        }
        let data = await requestModel.findById(id);
        if (!data) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (data.donorId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (data.status !== "Pending") {
            return res.status(400).send({ "message": "Request Already Processed" });
        }
        let resource = await resourceModel.findById(data.resourceId);
        if (status === "Accepted") {
            if (!resource || resource.status !== "Available") {
                return res.status(400).send({ "message": "Resource Is Not Available" });
            }
            await resourceModel.findByIdAndUpdate(data.resourceId, { status: "Reserved" });
            await requestModel.updateMany({ resourceId: data.resourceId, _id: { $ne: id }, status: "Pending" }, { status: "Rejected" });
        }
        let updated = await requestModel.findByIdAndUpdate(id, { status: status }, { new: true, runValidators: true });
        res.status(200).send({ "message": "Request Status Updated", "data": updated });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const deleteRequest = async (req, res) => {
    let id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        let data = await requestModel.findById(id);
        if (!data) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (data.receiverId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (data.status !== "Pending") {
            return res.status(400).send({ "message": "Only Pending Requests Can Be Deleted" });
        }
        await requestModel.findByIdAndDelete(id);
        res.status(200).send({ "message": "Request Deleted Successfully" });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const singleRequest = async (req, res) => {
    let id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        let data = await requestModel.findById(id).populate("resourceId").populate("receiverId", "name email phone city").populate("donorId", "name email phone city").populate("volunteerId", "name email phone city");
        if (!data) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        let userId = req.user._id.toString();
        let receiverId = data.receiverId ? data.receiverId._id.toString() : "";
        let donorId = data.donorId ? data.donorId._id.toString() : "";
        let volunteerId = data.volunteerId ? data.volunteerId._id.toString() : "";
        if (req.user.role !== "Admin" && receiverId !== userId && donorId !== userId && volunteerId !== userId) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const assignVolunteer = async (req, res) => {
    let id = req.params.id;
    let volunteerId = req.params.volunteerId;
    try {
        if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(volunteerId)) {
            return res.status(400).send({ "message": "Invalid Request Or Volunteer Id" });
        }
        let volunteer = await userModel.findOne({ _id: volunteerId, role: "Volunteer", isActive: true, isVerified: true });
        if (!volunteer) {
            return res.status(404).send({ "message": "Verified Volunteer Not Found" });
        }
        let request = await requestModel.findById(id);
        if (!request) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (request.status !== "Accepted") {
            return res.status(400).send({ "message": "Volunteer Can Be Assigned Only After Request Acceptance" });
        }
        let data = await requestModel.findByIdAndUpdate(id, { volunteerId: volunteerId }, { new: true, runValidators: true });
        res.status(200).send({ "message": "Volunteer Assigned Successfully", "data": data });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Volunteer = async (req, res) => {
    let id = req.params.volunteerId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Volunteer Id" });
        }
        if (req.user.role === "Volunteer" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        let data = await requestModel.find({ volunteerId: id }).populate("resourceId").populate("receiverId", "name email phone city").populate("donorId", "name email phone city");
        res.status(200).send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Picked = async (req, res) => {
    let id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        let request = await requestModel.findById(id);
        if (!request) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (!request.volunteerId || request.volunteerId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (request.status !== "Accepted") {
            return res.status(400).send({ "message": "Request Is Not Accepted" });
        }
        let data = await requestModel.findByIdAndUpdate(id, { pickupStatus: "Picked Up" }, { new: true, runValidators: true });
        res.status(200).send({ "message": "Resource Picked Up Successfully", "data": data });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Delivered = async (req, res) => {
    let id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        let request = await requestModel.findById(id);
        if (!request) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (!request.volunteerId || request.volunteerId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (request.pickupStatus !== "Picked Up") {
            return res.status(400).send({ "message": "Resource Must Be Picked Up First" });
        }
        if (request.deliveryStatus === "Delivered") {
            return res.status(400).send({ "message": "Resource Already Delivered" });
        }
        let data = await requestModel.findByIdAndUpdate(id, { deliveryStatus: "Delivered", status: "Completed" }, { new: true, runValidators: true });
        await resourceModel.findByIdAndUpdate(request.resourceId, { status: "Completed" });
        res.status(200).send({ "message": "Resource Delivered Successfully", "data": data });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = { createRequest, Request, receiverRequest, updateRequest, deleteRequest, singleRequest, assignVolunteer, Volunteer, Picked, Delivered };
