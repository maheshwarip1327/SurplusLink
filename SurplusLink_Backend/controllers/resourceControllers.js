const mongoose = require('mongoose');
const resourceModel = require('../models/resourceSchema');
const requestModel = require('../models/requestSchema');
const reportModel = require('../models/reportSchema');
const { isValidCoordinates, haversineDistanceKm } = require('../utils/geo');
const { notifyAdmins, notifyUsers } = require('../utils/notifications');
const { recordAuditLog } = require('../utils/auditLog');
const { deleteLocalImageIfOwned, persistUploadedImage } = require('../middlewares/upload');

const escapeRegex = (val) => String(val).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const Resource = async (req, res) => {
    try {
        const {
            search,
            category,
            district,
            city,
            area,
            verificationStatus,
            status,
            expiringBefore,
            maxDistanceKm,
            sort,
            lat,
            lng,
            page,
            limit
        } = req.query;

        const now = new Date();
        const filter = { isArchived: { $ne: true } };

        if (req.user.role === "Admin") {
            if (verificationStatus) filter.verificationStatus = verificationStatus;
            if (status) filter.status = status;
        } else {
            filter.verificationStatus = "Verified";
            filter.status = "Available";
            filter.isActive = true;
            filter.$or = [{ expiryDate: null }, { expiryDate: { $gt: now } }];
        }

        if (category) filter.category = category;
        if (district && String(district).trim()) {
            filter.district = new RegExp(escapeRegex(district), 'i');
        }
        if (city && String(city).trim()) {
            filter.city = new RegExp(escapeRegex(city), 'i');
        }
        if (area && String(area).trim()) {
            filter.area = new RegExp(escapeRegex(area), 'i');
        }
        if (expiringBefore) {
            const expDate = new Date(expiringBefore);
            if (!Number.isNaN(expDate.getTime())) {
                filter.expiryDate = { $ne: null, $lte: expDate };
            }
        }
        if (search && String(search).trim()) {
            const rx = new RegExp(escapeRegex(search), 'i');
            filter.$and = (filter.$and || []).concat([
                { $or: [{ title: rx }, { description: rx }] }
            ]);
        }

        const hasPagination = page !== undefined || limit !== undefined;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

        const sortSpec = sort === 'expiry' ? { expiryDate: 1, createdAt: -1 } : { createdAt: -1 };
        const needsGeoPass = (lat !== undefined && lng !== undefined) && (sort === 'nearest' || maxDistanceKm !== undefined);
        const donorSelect = req.user.role === "Admin" ? "name email phone city location" : "name city";

        if (!needsGeoPass && hasPagination) {
            const [data, total] = await Promise.all([
                resourceModel
                    .find(filter)
                    .populate("donorId", donorSelect)
                    .sort(sortSpec)
                    .skip((pageNum - 1) * limitNum)
                    .limit(limitNum),
                resourceModel.countDocuments(filter)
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

        let data = await resourceModel
            .find(filter)
            .populate("donorId", needsGeoPass ? "name email phone city location" : donorSelect)
            .sort(sortSpec);

        if (lat !== undefined && lng !== undefined) {
            const origin = { latitude: Number(lat), longitude: Number(lng) };
            if (isValidCoordinates(origin.latitude, origin.longitude)) {
                const maxDist = maxDistanceKm !== undefined ? Number(maxDistanceKm) : null;
                data = data.map((doc) => {
                    const obj = doc.toObject();
                    const targetCoord =
                        obj.location?.latitude !== undefined
                            ? obj.location
                            : obj.donorId?.location;
                    obj.distanceKm = haversineDistanceKm(origin, targetCoord);
                    if (req.user.role !== "Admin" && obj.donorId) {
                        delete obj.donorId.location;
                        delete obj.donorId.email;
                        delete obj.donorId.phone;
                    }
                    return obj;
                });

                if (maxDist !== null && Number.isFinite(maxDist) && maxDist > 0) {
                    data = data.filter((obj) => obj.distanceKm !== null && obj.distanceKm <= maxDist);
                }

                if (sort === 'nearest') {
                    data.sort((a, b) => {
                        if (a.distanceKm === null && b.distanceKm === null) return 0;
                        if (a.distanceKm === null) return 1;
                        if (b.distanceKm === null) return -1;
                        return a.distanceKm - b.distanceKm;
                    });
                }
            }
        }

        if (hasPagination) {
            const total = data.length;
            const sliced = data.slice((pageNum - 1) * limitNum, pageNum * limitNum);
            return res.status(200).send({
                data: sliced,
                pagination: {
                    total,
                    page: pageNum,
                    limit: limitNum,
                    totalPages: Math.ceil(total / limitNum) || 1
                }
            });
        }

        return res.status(200).send(data);
    }
    catch (err) {
        console.error("GetResources Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const addResource = async (req, res) => {
    const userData = { ...req.body };
    try {
        if (!req.user.isVerified) {
            return res.status(403).send({ "message": "Donor Account Not Verified" });
        }

        const qty = Number(userData.quantity);
        if (!Number.isFinite(qty) || qty < 1) {
            return res.status(400).send({ "message": "Quantity Must Be At Least 1" });
        }

        if (userData.expiryDate) {
            const exp = new Date(userData.expiryDate);
            if (Number.isNaN(exp.getTime()) || exp <= new Date()) {
                return res.status(400).send({ "message": "Expiry Date Must Be In The Future" });
            }
            userData.expiryDate = exp;
        } else {
            userData.expiryDate = null;
        }

        if (userData.location && (userData.location.latitude !== undefined || userData.location.longitude !== undefined)) {
            const lat = Number(userData.location.latitude);
            const lng = Number(userData.location.longitude);
            if (!isValidCoordinates(lat, lng)) {
                return res.status(400).send({ "message": "Invalid Resource Coordinates" });
            }
            userData.location = { latitude: lat, longitude: lng };
        } else if (req.user.location?.latitude !== undefined && req.user.location?.longitude !== undefined) {
            userData.location = {
                latitude: req.user.location.latitude,
                longitude: req.user.location.longitude
            };
        } else {
            delete userData.location;
        }

        userData.donorId = req.user._id;
        userData.quantity = qty;
        userData.totalQuantity = qty;
        userData.availableQuantity = qty;
        userData.reservedQuantity = 0;

        delete userData.status;
        delete userData.verificationStatus;
        delete userData.isActive;

        const created = await resourceModel.create(userData);

        await notifyAdmins({
            type: 'ADMIN_ALERT',
            title: 'New Resource Pending Verification',
            message: `${req.user.name} listed "${created.title}" (${created.quantity} ${created.unit}).`,
            relatedResourceId: created._id
        });

        return res.status(201).send({ "message": "Resource Added Successfully", "data": created });
    }
    catch (err) {
        if (err.name === "ValidationError") {
            return res.status(400).send({ "message": err.message });
        }
        console.error("AddResource Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const donorResource = async (req, res) => {
    const id = req.params.donorId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Donor Id" });
        }
        if (req.user.role === "Donor" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        const data = await resourceModel
            .find({ donorId: id, isArchived: { $ne: true } })
            .populate("donorId", "name email phone city")
            .sort({ createdAt: -1 });
        return res.status(200).send(data);
    }
    catch (err) {
        console.error("DonorResource Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getResource = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        const donorSelect = req.user.role === "Admin" ? "name email phone city location" : "name city";
        const data = await resourceModel.findById(id).populate("donorId", donorSelect);
        if (!data) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        const ownerId = data.donorId ? data.donorId._id.toString() : "";
        if (req.user.role !== "Admin" && req.user._id.toString() !== ownerId && data.verificationStatus !== "Verified") {
            return res.status(403).send({ "message": "Access Denied" });
        }
        return res.status(200).send(data);
    }
    catch (err) {
        console.error("GetResource Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateResource = async (req, res) => {
    const body = req.body || {};
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        if (
            body.availableQuantity !== undefined ||
            body.totalQuantity !== undefined ||
            body.reservedQuantity !== undefined
        ) {
            return res.status(400).send({ "message": "Direct Modification Of Inventory Quantities Is Not Allowed" });
        }

        const resource = await resourceModel.findById(id);
        if (!resource || resource.isArchived) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        if (resource.donorId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (resource.status !== "Available" || (resource.reservedQuantity || 0) > 0) {
            return res.status(400).send({ "message": "Only Available Unreserved Resources Can Be Updated" });
        }

        const allowedFields = ["title", "description", "category", "quantity", "unit", "image", "district", "city", "area", "expiryDate", "location"];
        const userData = {};
        for (const field of allowedFields) {
            if (body[field] !== undefined) {
                userData[field] = body[field];
            }
        }

        if (userData.quantity !== undefined) {
            const qty = Number(userData.quantity);
            if (!Number.isFinite(qty) || qty < 1) {
                return res.status(400).send({ "message": "Quantity Must Be At Least 1" });
            }
            userData.quantity = qty;
            userData.totalQuantity = qty;
            userData.availableQuantity = qty;
        }

        if (userData.expiryDate !== undefined) {
            if (userData.expiryDate === null || userData.expiryDate === '') {
                userData.expiryDate = null;
            } else {
                const exp = new Date(userData.expiryDate);
                if (Number.isNaN(exp.getTime()) || exp <= new Date()) {
                    return res.status(400).send({ "message": "Expiry Date Must Be In The Future" });
                }
                userData.expiryDate = exp;
            }
        }

        if (userData.location !== undefined) {
            if (userData.location === null) {
                delete userData.location;
            } else {
                const lat = Number(userData.location.latitude);
                const lng = Number(userData.location.longitude);
                if (!isValidCoordinates(lat, lng)) {
                    return res.status(400).send({ "message": "Invalid Resource Coordinates" });
                }
                userData.location = { latitude: lat, longitude: lng };
            }
        }

        const data = await resourceModel.findByIdAndUpdate(id, userData, { returnDocument: 'after', runValidators: true });
        return res.status(200).send({ "message": "Field Updated Successfully", "data": data });
    }
    catch (err) {
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).send({ "message": err.message });
        }
        console.error("UpdateResource Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const uploadResourceImage = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        if (!req.file) {
            return res.status(400).send({ "message": "Image File Is Required" });
        }
        const resource = await resourceModel.findById(id);
        if (!resource) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        if (resource.donorId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }

        const newUrl = await persistUploadedImage(req.file);
        const oldUrl = resource.image;
        const updated = await resourceModel.findByIdAndUpdate(id, { image: newUrl }, { returnDocument: 'after' });

        deleteLocalImageIfOwned(oldUrl);

        return res.status(200).send({
            "message": "Resource Image Updated Successfully",
            "data": updated
        });
    } catch (err) {
        if (err.statusCode === 400) {
            return res.status(400).send({ "message": err.message });
        }
        console.error("UploadResourceImage Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const deactivateResource = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        const resource = await resourceModel.findById(id);
        if (!resource) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        if (req.user.role === "Donor" && resource.donorId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if ((resource.reservedQuantity || 0) > 0 || resource.status === "Reserved") {
            return res.status(400).send({ "message": "Resource With Reserved Deliveries Cannot Be Deactivated" });
        }

        const updated = await resourceModel.findByIdAndUpdate(id, { isActive: false }, { returnDocument: 'after' });

        const pendingReqs = await requestModel.find({ resourceId: id, status: "Pending" }).select("_id receiverId");
        if (pendingReqs.length > 0) {
            await requestModel.updateMany(
                { _id: { $in: pendingReqs.map((r) => r._id) }, status: "Pending" },
                {
                    $set: { status: "Cancelled", cancelledAt: new Date() },
                    $push: {
                        statusHistory: {
                            status: "Cancelled",
                            changedBy: req.user._id,
                            role: req.user.role,
                            note: "Resource deactivated by donor"
                        }
                    }
                }
            );

            await notifyUsers({
                recipientIds: pendingReqs.map((r) => r.receiverId),
                type: 'REQUEST_CANCELLED',
                title: 'Resource Deactivated',
                message: `"${resource.title}" was deactivated before request acceptance.`,
                relatedResourceId: resource._id
            });
        }

        if (req.user.role === "Admin") {
            await recordAuditLog({
                adminId: req.user._id,
                action: "RESOURCE_DEACTIVATED",
                targetEntity: "Resource",
                targetId: resource._id,
                previousValue: { isActive: resource.isActive },
                newValue: { isActive: false }
            });
        }

        return res.status(200).send({ "message": "Resource Deactivated Successfully", "data": updated });
    } catch (err) {
        console.error("DeactivateResource Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const deleteResource = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        const resource = await resourceModel.findById(id);
        if (!resource || resource.isArchived) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        if (req.user.role === "Donor" && resource.donorId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (resource.status === "Reserved" || (resource.reservedQuantity || 0) > 0) {
            return res.status(400).send({ "message": "Reserved Resource Cannot Be Deleted" });
        }

        const [hasRequests, hasReports] = await Promise.all([
            requestModel.exists({ resourceId: id }),
            reportModel.exists({ resourceId: id })
        ]);

        if (hasRequests || hasReports) {
            await resourceModel.findByIdAndUpdate(id, {
                isActive: false,
                isArchived: true,
                archivedAt: new Date()
            });
            await requestModel.updateMany(
                { resourceId: id, status: "Pending" },
                {
                    $set: { status: "Cancelled", cancelledAt: new Date() },
                    $push: {
                        statusHistory: {
                            status: "Cancelled",
                            changedBy: req.user._id,
                            role: req.user.role,
                            note: "Resource archived on deletion"
                        }
                    }
                }
            );
        } else {
            await resourceModel.findByIdAndDelete(id);
            deleteLocalImageIfOwned(resource.image);
        }

        if (req.user.role === "Admin") {
            await recordAuditLog({
                adminId: req.user._id,
                action: "RESOURCE_DELETED",
                targetEntity: "Resource",
                targetId: resource._id,
                previousValue: { title: resource.title, status: resource.status }
            });
        }

        return res.status(200).send({ "message": "Resource is Deleted" });
    }
    catch (err) {
        console.error("DeleteResource Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const verifyResource = async (req, res) => {
    const id = req.params.id;
    const status = req.body.verificationStatus;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }
        if (!["Verified", "Rejected"].includes(status)) {
            return res.status(400).send({ "message": "Invalid Verification Status" });
        }
        const existing = await resourceModel.findById(id).select("verificationStatus donorId title");
        if (!existing) {
            return res.status(404).send({ "message": "Resource Not Found" });
        }
        const data = await resourceModel.findByIdAndUpdate(
            id,
            { verificationStatus: status },
            { returnDocument: 'after', runValidators: true }
        );

        await recordAuditLog({
            adminId: req.user._id,
            action: status === "Verified" ? "RESOURCE_VERIFIED" : "RESOURCE_REJECTED",
            targetEntity: "Resource",
            targetId: existing._id,
            previousValue: { verificationStatus: existing.verificationStatus },
            newValue: { verificationStatus: status }
        });

        await notifyUsers({
            recipientIds: [existing.donorId],
            type: 'RESOURCE_VERIFICATION',
            title: `Resource ${status}`,
            message: `Your listing "${existing.title}" has been ${status.toLowerCase()} by an Admin steward.`,
            relatedResourceId: existing._id
        });

        return res.status(200).send({ "message": "Resource Verification Updated", "data": data });
    }
    catch (err) {
        console.error("VerifyResource Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = {
    Resource,
    addResource,
    donorResource,
    getResource,
    updateResource,
    uploadResourceImage,
    deactivateResource,
    deleteResource,
    verifyResource
};
