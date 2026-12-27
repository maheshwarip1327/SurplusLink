const mongoose = require('mongoose');
const requestModel = require('../models/requestSchema');
const resourceModel = require('../models/resourceSchema');
const userModel = require('../models/userSchema');
const { isValidCoordinates, haversineDistanceKm, estimateEtaMinutes, fetchRoadRoute } = require('../utils/geo');
const { notifyUsers, notifyAdmins } = require('../utils/notifications');
const { withOptionalTransaction } = require('../utils/transactions');
const { recordAuditLog } = require('../utils/auditLog');
const { getIO, revokeTrackingRoomAccess } = require('../config/socket');

const ACTIVE_REQUEST_STATUSES = ["Pending", "Accepted", "Volunteer Assigned", "Picked Up"];

const getEffectiveAvailableQty = (resource) => {
    if (typeof resource.availableQuantity === 'number') return resource.availableQuantity;
    return typeof resource.quantity === 'number' ? resource.quantity : 0;
};

const ensureInventoryFieldsOnResource = async (resourceId, session) => {
    const query = resourceModel.findById(resourceId);
    if (session) query.session(session);
    const resDoc = await query;
    if (!resDoc) return null;

    if (resDoc.availableQuantity === undefined || resDoc.availableQuantity === null) {
        resDoc.availableQuantity = resDoc.quantity;
        resDoc.totalQuantity = resDoc.totalQuantity ?? resDoc.quantity;
        resDoc.reservedQuantity = resDoc.reservedQuantity ?? 0;
        await resDoc.save(session ? { session } : {});
    }
    return resDoc;
};

const syncVolunteerActiveCount = async (volunteerId, session) => {
    if (!volunteerId) return;
    const countQuery = requestModel.countDocuments({
        volunteerId,
        status: { $in: ["Volunteer Assigned", "Picked Up"] }
    });
    if (session) countQuery.session(session);
    const activeCount = await countQuery;

    await userModel.findByIdAndUpdate(
        volunteerId,
        { activeAssignmentsCount: activeCount },
        { session: session || undefined }
    );
};

const createRequest = async (req, res) => {
    const reqData = req.body || {};
    try {
        const resourceId = reqData.resourceId;
        const requestedQuantity = Number(reqData.requestedQuantity);
        if (!mongoose.isValidObjectId(resourceId)) {
            return res.status(400).send({ "message": "Invalid Resource Id" });
        }

        const resource = await resourceModel.findById(resourceId);
        if (!resource || resource.isArchived || resource.verificationStatus !== "Verified" || !resource.isActive || resource.status !== "Available") {
            return res.status(404).send({ "message": "Resource Not Available" });
        }
        if (resource.expiryDate && resource.expiryDate <= new Date()) {
            return res.status(400).send({ "message": "Resource Has Expired" });
        }

        const availableQty = getEffectiveAvailableQty(resource);
        if (!Number.isFinite(requestedQuantity) || requestedQuantity < 1) {
            return res.status(400).send({ "message": "Invalid Requested Quantity" });
        }
        if (requestedQuantity > availableQty) {
            return res.status(400).send({ "message": "Requested Quantity Exceeds Available Quantity" });
        }

        if (resource.donorId && resource.donorId.toString() === req.user._id.toString()) {
            return res.status(400).send({ "message": "You Cannot Request Your Own Resource" });
        }

        const existing = await requestModel.findOne({
            resourceId: resourceId,
            receiverId: req.user._id,
            status: { $in: ACTIVE_REQUEST_STATUSES }
        });
        if (existing) {
            return res.status(400).send({ "message": "You Have Already Requested This Resource" });
        }

        const created = await requestModel.create({
            resourceId: resourceId,
            requestedQuantity: requestedQuantity,
            message: reqData.message || "",
            receiverId: req.user._id,
            donorId: resource.donorId,
            statusHistory: [{
                status: "Pending",
                changedBy: req.user._id,
                role: req.user.role,
                note: "Request submitted by receiver"
            }]
        });

        await notifyUsers({
            recipientIds: [resource.donorId],
            type: 'NEW_REQUEST',
            title: 'New Surplus Request',
            message: `${req.user.name} requested ${requestedQuantity} ${resource.unit} of "${resource.title}".`,
            relatedResourceId: resource._id,
            relatedRequestId: created._id
        });

        return res.status(201).send({ "message": "Request Sent Successfully", "data": created });
    }
    catch (err) {
        if (err.code === 11000) {
            return res.status(400).send({ "message": "You Have Already Requested This Resource" });
        }
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).send({ "message": err.message });
        }
        console.error("CreateRequest Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const matchDonors = async (req, res) => {
    try {
        const source = req.method === 'GET' ? req.query : (req.body || {});
        const { category, requestedQuantity, city, area, latitude, longitude, notifyDonors } = source;

        const qty = Number(requestedQuantity || 1);
        if (!Number.isFinite(qty) || qty < 1) {
            return res.status(400).send({ "message": "Invalid Requested Quantity" });
        }

        const now = new Date();
        const filter = {
            verificationStatus: "Verified",
            status: "Available",
            isActive: true,
            isArchived: { $ne: true },
            $and: [
                { $or: [{ availableQuantity: { $gte: qty } }, { availableQuantity: { $exists: false }, quantity: { $gte: qty } }] },
                { $or: [{ expiryDate: null }, { expiryDate: { $gt: now } }] }
            ]
        };

        if (category) {
            filter.category = category;
        }

        const candidates = await resourceModel
            .find(filter)
            .populate("donorId", "name email phone city area address location isVerified isActive");

        const receiverCoord =
            latitude !== undefined && longitude !== undefined
                ? { latitude: Number(latitude), longitude: Number(longitude) }
                : req.user.location?.latitude !== undefined
                    ? req.user.location
                    : null;

        const targetCity = String(city || req.user.city || "").trim().toLowerCase();
        const targetArea = String(area || "").trim().toLowerCase();

        const ranked = candidates
            .filter((resDoc) => resDoc.donorId && resDoc.donorId.isActive && resDoc.donorId.isVerified)
            .map((resDoc) => {
                const donor = resDoc.donorId;
                const availableQty = getEffectiveAvailableQty(resDoc);
                const donorCoord =
                    resDoc.location?.latitude !== undefined
                        ? resDoc.location
                        : donor.location?.latitude !== undefined
                            ? donor.location
                            : null;

                const distanceKm = haversineDistanceKm(receiverCoord, donorCoord);

                let score = 0;
                if (targetCity && resDoc.city?.toLowerCase() === targetCity) score += 40;
                if (targetArea && resDoc.area?.toLowerCase() === targetArea) score += 25;
                if (distanceKm !== null) {
                    score += Math.max(0, 35 - Math.min(35, distanceKm));
                }
                if (resDoc.expiryDate) {
                    const hoursLeft = (resDoc.expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60);
                    if (hoursLeft <= 48) score += 15;
                }

                return {
                    resourceId: resDoc._id,
                    title: resDoc.title,
                    category: resDoc.category,
                    availableQuantity: availableQty,
                    unit: resDoc.unit,
                    city: resDoc.city,
                    area: resDoc.area,
                    expiryDate: resDoc.expiryDate,
                    distanceKm,
                    relevanceScore: Number(score.toFixed(1)),
                    donor: {
                        _id: donor._id,
                        name: donor.name,
                        city: donor.city
                    }
                };
            })
            .sort((a, b) => {
                if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
                if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
                return 0;
            });

        if (notifyDonors === true && ranked.length > 0) {
            const topDonorIds = ranked.slice(0, 5).map((m) => m.donor._id);
            await notifyUsers({
                recipientIds: topDonorIds,
                type: 'MATCH_SUGGESTION',
                title: 'Matching Receiver Need Nearby',
                message: `${req.user.name} is looking for ${qty} units${category ? ` in ${category}` : ''}.`
            });
        }

        return res.status(200).send({
            count: ranked.length,
            matches: ranked
        });
    } catch (err) {
        console.error("MatchDonors Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Request = async (req, res) => {
    const id = req.params.donorId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Donor Id" });
        }
        if (req.user.role === "Donor" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        const data = await requestModel
            .find({ donorId: id })
            .populate("resourceId")
            .populate("receiverId", "name email phone city")
            .populate("volunteerId", "name email phone city")
            .sort({ createdAt: -1 });
        return res.status(200).send(data);
    }
    catch (err) {
        console.error("DonorRequests Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const receiverRequest = async (req, res) => {
    const id = req.params.receiverId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Receiver Id" });
        }
        if (req.user.role === "Receiver" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        const data = await requestModel
            .find({ receiverId: id })
            .populate("resourceId")
            .populate("donorId", "name email phone city")
            .populate("volunteerId", "name email phone city")
            .sort({ createdAt: -1 });
        return res.status(200).send(data);
    }
    catch (err) {
        console.error("ReceiverRequests Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateRequest = async (req, res) => {
    const id = req.params.id;
    const status = req.params.status;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        if (!["Accepted", "Rejected"].includes(status)) {
            return res.status(400).send({ "message": "Invalid Request Status" });
        }

        const result = await withOptionalTransaction(async (session) => {
            const reqQuery = requestModel.findById(id);
            if (session) reqQuery.session(session);
            const data = await reqQuery;

            if (!data) {
                return { status: 404, body: { "message": "Request Not Found" } };
            }
            if (data.donorId.toString() !== req.user._id.toString()) {
                return { status: 403, body: { "message": "Access Denied" } };
            }

            if (status === "Accepted") {
                if (data.status !== "Pending") {
                    return { status: 400, body: { "message": "Request Already Processed" } };
                }

                const resDoc = await ensureInventoryFieldsOnResource(data.resourceId, session);
                if (!resDoc || !resDoc.isActive || resDoc.verificationStatus !== "Verified" || resDoc.status !== "Available") {
                    return { status: 400, body: { "message": "Resource Is Not Available" } };
                }
                if (resDoc.expiryDate && resDoc.expiryDate <= new Date()) {
                    return { status: 400, body: { "message": "Resource Has Expired" } };
                }

                const deductedResource = await resourceModel.findOneAndUpdate(
                    {
                        _id: data.resourceId,
                        status: "Available",
                        isActive: true,
                        availableQuantity: { $gte: data.requestedQuantity }
                    },
                    {
                        $inc: {
                            availableQuantity: -data.requestedQuantity,
                            quantity: -data.requestedQuantity,
                            reservedQuantity: data.requestedQuantity
                        }
                    },
                    { returnDocument: 'after', session: session || undefined }
                );

                if (!deductedResource) {
                    return { status: 400, body: { "message": "Requested Quantity Exceeds Available Quantity" } };
                }

                if (deductedResource.availableQuantity === 0) {
                    await resourceModel.findByIdAndUpdate(
                        deductedResource._id,
                        { status: "Reserved" },
                        { session: session || undefined }
                    );
                    await requestModel.updateMany(
                        { resourceId: data.resourceId, _id: { $ne: id }, status: "Pending" },
                        {
                            status: "Rejected",
                            rejectedAt: new Date(),
                            $push: {
                                statusHistory: {
                                    status: "Rejected",
                                    changedBy: req.user._id,
                                    role: req.user.role,
                                    note: "Auto-rejected: remaining resource quantity reached 0"
                                }
                            }
                        },
                        { session: session || undefined }
                    );
                }

                const updated = await requestModel.findOneAndUpdate(
                    { _id: id, status: "Pending" },
                    {
                        status: "Accepted",
                        acceptedAt: new Date(),
                        $push: {
                            statusHistory: {
                                status: "Accepted",
                                changedBy: req.user._id,
                                role: req.user.role,
                                note: `Accepted ${data.requestedQuantity} units`
                            }
                        }
                    },
                    { returnDocument: 'after', runValidators: true, session: session || undefined }
                );

                return {
                    status: 200,
                    body: { "message": "Request Status Updated", "data": updated },
                    notify: {
                        recipientIds: [data.receiverId],
                        type: 'REQUEST_ACCEPTED',
                        title: 'Request Accepted',
                        message: `Your request for ${data.requestedQuantity} units has been accepted by ${req.user.name}.`,
                        relatedResourceId: data.resourceId,
                        relatedRequestId: data._id
                    }
                };
            }

            // Rejecting: allowed from Pending, Accepted, or Volunteer Assigned (before Picked Up)
            if (!["Pending", "Accepted", "Volunteer Assigned"].includes(data.status)) {
                return { status: 400, body: { "message": "Request Cannot Be Rejected After Pickup" } };
            }

            const hadReservedStock = ["Accepted", "Volunteer Assigned"].includes(data.status);
            if (hadReservedStock) {
                await ensureInventoryFieldsOnResource(data.resourceId, session);
                const restored = await resourceModel.findOneAndUpdate(
                    { _id: data.resourceId, reservedQuantity: { $gte: data.requestedQuantity } },
                    {
                        $inc: {
                            availableQuantity: data.requestedQuantity,
                            quantity: data.requestedQuantity,
                            reservedQuantity: -data.requestedQuantity
                        }
                    },
                    { returnDocument: 'after', session: session || undefined }
                );
                if (restored && restored.availableQuantity > 0 && restored.status === "Reserved") {
                    await resourceModel.findByIdAndUpdate(
                        restored._id,
                        { status: "Available" },
                        { session: session || undefined }
                    );
                }
            }

            const updated = await requestModel.findByIdAndUpdate(
                id,
                {
                    status: "Rejected",
                    rejectedAt: new Date(),
                    "tracking.isActive": false,
                    $push: {
                        statusHistory: {
                            status: "Rejected",
                            changedBy: req.user._id,
                            role: req.user.role,
                            note: hadReservedStock
                                ? "Rejected by donor after acceptance; reserved stock restored"
                                : "Rejected by donor"
                        }
                    }
                },
                { returnDocument: 'after', runValidators: true, session: session || undefined }
            );

            if (data.volunteerId) {
                await syncVolunteerActiveCount(data.volunteerId, session);
            }

            return {
                status: 200,
                body: { "message": "Request Status Updated", "data": updated },
                notify: {
                    recipientIds: [data.receiverId, data.volunteerId].filter(Boolean),
                    type: 'REQUEST_REJECTED',
                    title: 'Request Rejected',
                    message: `Request was declined by ${req.user.name}.`,
                    relatedResourceId: data.resourceId,
                    relatedRequestId: data._id
                }
            };
        });

        if (result.notify) {
            await notifyUsers(result.notify);
        }
        if (result.status === 200 && status === "Rejected") {
            revokeTrackingRoomAccess(id);
        }
        return res.status(result.status).send(result.body);
    }
    catch (err) {
        console.error("UpdateRequest Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const cancelRequest = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }

        const result = await withOptionalTransaction(async (session) => {
            const reqQuery = requestModel.findById(id);
            if (session) reqQuery.session(session);
            const data = await reqQuery;

            if (!data) {
                return { status: 404, body: { "message": "Request Not Found" } };
            }
            if (data.receiverId.toString() !== req.user._id.toString()) {
                return { status: 403, body: { "message": "Access Denied" } };
            }
            if (!["Pending", "Accepted", "Volunteer Assigned"].includes(data.status)) {
                return { status: 400, body: { "message": "Request Cannot Be Cancelled In Current Status" } };
            }

            const hadReservedStock = ["Accepted", "Volunteer Assigned"].includes(data.status);
            if (hadReservedStock) {
                await ensureInventoryFieldsOnResource(data.resourceId, session);
                const restored = await resourceModel.findOneAndUpdate(
                    { _id: data.resourceId, reservedQuantity: { $gte: data.requestedQuantity } },
                    {
                        $inc: {
                            availableQuantity: data.requestedQuantity,
                            quantity: data.requestedQuantity,
                            reservedQuantity: -data.requestedQuantity
                        }
                    },
                    { returnDocument: 'after', session: session || undefined }
                );
                if (restored && restored.availableQuantity > 0 && restored.status === "Reserved") {
                    await resourceModel.findByIdAndUpdate(
                        restored._id,
                        { status: "Available" },
                        { session: session || undefined }
                    );
                }
            }

            const updated = await requestModel.findByIdAndUpdate(
                id,
                {
                    status: "Cancelled",
                    cancelledAt: new Date(),
                    "tracking.isActive": false,
                    $push: {
                        statusHistory: {
                            status: "Cancelled",
                            changedBy: req.user._id,
                            role: req.user.role,
                            note: hadReservedStock ? "Cancelled by receiver; reserved stock restored" : "Cancelled by receiver"
                        }
                    }
                },
                { returnDocument: 'after', session: session || undefined }
            );

            if (data.volunteerId) {
                await syncVolunteerActiveCount(data.volunteerId, session);
            }

            return {
                status: 200,
                body: { "message": "Request Cancelled Successfully", "data": updated },
                recipients: [data.donorId, data.volunteerId].filter(Boolean),
                requestId: data._id,
                resourceId: data.resourceId
            };
        });

        if (result.recipients && result.recipients.length > 0) {
            await notifyUsers({
                recipientIds: result.recipients,
                type: 'REQUEST_CANCELLED',
                title: 'Request Cancelled',
                message: `${req.user.name} cancelled their request.`,
                relatedResourceId: result.resourceId,
                relatedRequestId: result.requestId
            });
        }
        if (result.status === 200) {
            revokeTrackingRoomAccess(id);
        }
        return res.status(result.status).send(result.body);
    } catch (err) {
        console.error("CancelRequest Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const deleteRequest = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        const data = await requestModel.findById(id);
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
        return res.status(200).send({ "message": "Request Deleted Successfully" });
    }
    catch (err) {
        console.error("DeleteRequest Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const singleRequest = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        const data = await requestModel
            .findById(id)
            .populate("resourceId")
            .populate("receiverId", "name email phone city address location")
            .populate("donorId", "name email phone city address location")
            .populate("volunteerId", "name email phone city currentLocation");
        if (!data) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        const userId = req.user._id.toString();
        const receiverId = data.receiverId ? data.receiverId._id.toString() : "";
        const donorId = data.donorId ? data.donorId._id.toString() : "";
        const volunteerId = data.volunteerId ? data.volunteerId._id.toString() : "";
        if (req.user.role !== "Admin" && receiverId !== userId && donorId !== userId && volunteerId !== userId) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        return res.status(200).send(data);
    }
    catch (err) {
        console.error("SingleRequest Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const assignVolunteer = async (req, res) => {
    const id = req.params.id;
    const volunteerId = req.params.volunteerId;
    let reservedSlot = false;
    try {
        if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(volunteerId)) {
            return res.status(400).send({ "message": "Invalid Request Or Volunteer Id" });
        }

        const request = await requestModel.findById(id);
        if (!request) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (!["Accepted", "Volunteer Assigned"].includes(request.status)) {
            return res.status(400).send({ "message": "Volunteer Can Be Assigned Only After Request Acceptance" });
        }
        if (request.volunteerId && request.volunteerId.toString() === volunteerId) {
            return res.status(400).send({ "message": "Volunteer Is Already Assigned To This Request" });
        }

        // Atomic capacity check-and-increment prevents concurrent over-assignment
        const volunteer = await userModel.findOneAndUpdate(
            {
                _id: volunteerId,
                role: "Volunteer",
                isActive: true,
                isVerified: true,
                isAvailable: true,
                $expr: {
                    $lt: [
                        { $ifNull: ["$activeAssignmentsCount", 0] },
                        { $ifNull: ["$maxActiveDeliveries", 3] }
                    ]
                }
            },
            { $inc: { activeAssignmentsCount: 1 } },
            { returnDocument: 'after' }
        );

        if (!volunteer) {
            const exists = await userModel.findOne({ _id: volunteerId, role: "Volunteer", isActive: true, isVerified: true });
            if (!exists) {
                return res.status(404).send({ "message": "Verified Volunteer Not Found" });
            }
            if (exists.isAvailable === false) {
                return res.status(400).send({ "message": "Volunteer Is Currently Unavailable" });
            }
            return res.status(400).send({ "message": "Volunteer Has Reached Maximum Active Delivery Capacity" });
        }
        reservedSlot = true;

        const previousVolunteerId = request.volunteerId ? request.volunteerId.toString() : null;
        const isReassignment = Boolean(previousVolunteerId);
        const now = new Date();
        const history = Array.isArray(request.volunteerHistory) ? [...request.volunteerHistory] : [];
        if (isReassignment && history.length > 0) {
            const last = history[history.length - 1];
            if (!last.unassignedAt) {
                last.unassignedAt = now;
                last.reason = req.body?.reason || "Reassigned by Admin";
            }
        }
        history.push({
            volunteerId: volunteer._id,
            assignedBy: req.user._id,
            assignedAt: now,
            reason: req.body?.reason || (isReassignment ? "Reassigned" : "Initial assignment")
        });

        const expectedVolunteerId = request.volunteerId ? request.volunteerId : null;
        const assignmentFilter = {
            _id: id,
            status: { $in: ["Accepted", "Volunteer Assigned"] },
            volunteerId: expectedVolunteerId
        };

        const data = await requestModel.findOneAndUpdate(
            assignmentFilter,
            {
                volunteerId: volunteerId,
                status: "Volunteer Assigned",
                assignedAt: now,
                volunteerHistory: history,
                "tracking.isActive": true,
                $push: {
                    statusHistory: {
                        status: "Volunteer Assigned",
                        changedBy: req.user._id,
                        role: req.user.role,
                        note: `Assigned to volunteer ${volunteer.name}`
                    }
                }
            },
            { returnDocument: 'after', runValidators: true }
        );

        if (!data) {
            await userModel.findByIdAndUpdate(volunteerId, { $inc: { activeAssignmentsCount: -1 } });
            reservedSlot = false;
            return res.status(409).send({ "message": "Request Assignment Was Modified Concurrently. Please Refresh And Try Again." });
        }

        // Assignment is now committed: never roll back volunteer capacity on post-commit audit/notification errors
        reservedSlot = false;

        try {
            if (previousVolunteerId) {
                await syncVolunteerActiveCount(previousVolunteerId, null);
                revokeTrackingRoomAccess(id, previousVolunteerId);
            }
        } catch (syncErr) {
            console.error("PostCommit PreviousVolunteerSync Error:", syncErr.message);
        }

        let auditLogged = true;
        try {
            await recordAuditLog({
                adminId: req.user._id,
                action: isReassignment ? "VOLUNTEER_REASSIGNED" : "VOLUNTEER_ASSIGNED",
                targetEntity: "Request",
                targetId: request._id,
                previousValue: { volunteerId: previousVolunteerId },
                newValue: { volunteerId },
                note: req.body?.reason || ""
            });
        } catch (auditErr) {
            auditLogged = false;
            console.error("PostCommit AssignAuditLog Error:", auditErr.message);
        }

        let notificationStatus = { delivered: true, queued: false };
        try {
            notificationStatus = await notifyUsers({
                recipientIds: [volunteer._id, request.donorId, request.receiverId],
                type: 'VOLUNTEER_ASSIGNED',
                title: 'Volunteer Courier Assigned',
                message: `${volunteer.name} has been assigned for pickup and delivery.`,
                relatedResourceId: request.resourceId,
                relatedRequestId: request._id
            });
        } catch (notifyErr) {
            notificationStatus = { delivered: false, queued: false };
            console.error("PostCommit AssignNotify Error:", notifyErr.message);
        }

        return res.status(200).send({
            "message": "Volunteer Assigned Successfully",
            "data": data,
            "auditLogged": auditLogged,
            "notificationQueued": Boolean(notificationStatus && notificationStatus.queued)
        });
    }
    catch (err) {
        if (reservedSlot) {
            await userModel.findByIdAndUpdate(volunteerId, { $inc: { activeAssignmentsCount: -1 } }).catch(() => {});
        }
        console.error("AssignVolunteer Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Volunteer = async (req, res) => {
    const id = req.params.volunteerId;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Volunteer Id" });
        }
        if (req.user.role === "Volunteer" && req.user._id.toString() !== id) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        const data = await requestModel
            .find({ volunteerId: id })
            .populate("resourceId")
            .populate("receiverId", "name email phone city address location")
            .populate("donorId", "name email phone city address location")
            .sort({ createdAt: -1 });
        return res.status(200).send(data);
    }
    catch (err) {
        console.error("VolunteerRequests Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Picked = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        const request = await requestModel.findById(id);
        if (!request) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (!request.volunteerId || request.volunteerId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (!["Accepted", "Volunteer Assigned"].includes(request.status)) {
            return res.status(400).send({ "message": "Request Is Not Accepted" });
        }
        if (request.pickupStatus === "Picked Up") {
            return res.status(400).send({ "message": "Resource Already Picked Up" });
        }

        const now = new Date();
        const data = await requestModel.findOneAndUpdate(
            {
                _id: id,
                volunteerId: req.user._id,
                pickupStatus: "Pending",
                status: { $in: ["Accepted", "Volunteer Assigned"] }
            },
            {
                pickupStatus: "Picked Up",
                status: "Picked Up",
                pickedUpAt: now,
                "tracking.isActive": true,
                $push: {
                    statusHistory: {
                        status: "Picked Up",
                        changedBy: req.user._id,
                        role: req.user.role,
                        note: "Picked up from donor"
                    }
                }
            },
            { returnDocument: 'after', runValidators: true }
        );

        if (!data) {
            return res.status(400).send({ "message": "Resource Already Picked Up" });
        }

        await notifyUsers({
            recipientIds: [request.donorId, request.receiverId],
            type: 'PICKUP_COMPLETED',
            title: 'Pickup Completed',
            message: `${req.user.name} picked up the surplus batch and is en route.`,
            relatedResourceId: request.resourceId,
            relatedRequestId: request._id
        });

        return res.status(200).send({ "message": "Resource Picked Up Successfully", "data": data });
    }
    catch (err) {
        console.error("Picked Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Delivered = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }

        const result = await withOptionalTransaction(async (session) => {
            const reqQuery = requestModel.findById(id);
            if (session) reqQuery.session(session);
            const request = await reqQuery;

            if (!request) {
                return { status: 404, body: { "message": "Request Not Found" } };
            }
            if (!request.volunteerId || request.volunteerId.toString() !== req.user._id.toString()) {
                return { status: 403, body: { "message": "Access Denied" } };
            }
            if (request.pickupStatus !== "Picked Up") {
                return { status: 400, body: { "message": "Resource Must Be Picked Up First" } };
            }
            if (request.deliveryStatus === "Delivered" || request.status === "Delivered") {
                return { status: 400, body: { "message": "Resource Already Delivered" } };
            }

            const now = new Date();
            const data = await requestModel.findOneAndUpdate(
                { _id: id, deliveryStatus: "Pending", pickupStatus: "Picked Up" },
                {
                    deliveryStatus: "Delivered",
                    status: "Delivered",
                    deliveredAt: now,
                    "tracking.isActive": false,
                    $push: {
                        statusHistory: {
                            status: "Delivered",
                            changedBy: req.user._id,
                            role: req.user.role,
                            note: "Delivered to receiver"
                        }
                    }
                },
                { returnDocument: 'after', runValidators: true, session: session || undefined }
            );

            if (!data) {
                return { status: 400, body: { "message": "Resource Already Delivered" } };
            }

            await ensureInventoryFieldsOnResource(request.resourceId, session);
            const updatedRes = await resourceModel.findOneAndUpdate(
                { _id: request.resourceId, reservedQuantity: { $gte: request.requestedQuantity } },
                { $inc: { reservedQuantity: -request.requestedQuantity } },
                { returnDocument: 'after', session: session || undefined }
            );

            if (updatedRes && updatedRes.availableQuantity === 0 && updatedRes.reservedQuantity === 0) {
                await resourceModel.findByIdAndUpdate(
                    updatedRes._id,
                    { status: "Completed" },
                    { session: session || undefined }
                );
            }

            await syncVolunteerActiveCount(request.volunteerId, session);

            return {
                status: 200,
                body: { "message": "Resource Delivered Successfully", "data": data },
                request
            };
        });

        if (result.request) {
            await notifyUsers({
                recipientIds: [result.request.donorId, result.request.receiverId],
                type: 'DELIVERY_COMPLETED',
                title: 'Delivery Completed',
                message: `Surplus delivery has been completed by ${req.user.name}.`,
                relatedResourceId: result.request.resourceId,
                relatedRequestId: result.request._id
            });
            await notifyAdmins({
                type: 'DELIVERY_COMPLETED',
                title: 'Dispatch Completed',
                message: `Volunteer ${req.user.name} completed delivery for request ${result.request._id}.`,
                relatedResourceId: result.request.resourceId,
                relatedRequestId: result.request._id
            });

            const io = getIO();
            if (io) {
                io.to(`tracking:${result.request._id.toString()}`).emit('tracking:stopped', {
                    requestId: result.request._id,
                    status: 'Delivered'
                });
                revokeTrackingRoomAccess(result.request._id);
            }
        }

        return res.status(result.status).send(result.body);
    }
    catch (err) {
        console.error("Delivered Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateVolunteerLocation = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }

        const lat = Number(req.body?.latitude);
        const lng = Number(req.body?.longitude);
        if (!isValidCoordinates(lat, lng)) {
            return res.status(400).send({ "message": "Valid Latitude (-90 to 90) And Longitude (-180 to 180) Are Required" });
        }

        const request = await requestModel
            .findById(id)
            .populate("donorId", "location")
            .populate("receiverId", "location");

        if (!request) {
            return res.status(404).send({ "message": "Request Not Found" });
        }
        if (!request.volunteerId || request.volunteerId.toString() !== req.user._id.toString()) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        if (!["Volunteer Assigned", "Picked Up"].includes(request.status)) {
            return res.status(400).send({ "message": "Live Tracking Is Only Allowed For Active Deliveries" });
        }

        const destination =
            request.pickupStatus === "Picked Up"
                ? request.receiverId?.location
                : request.donorId?.location;

        const distanceKm = haversineDistanceKm({ latitude: lat, longitude: lng }, destination);
        const etaMinutes = estimateEtaMinutes(distanceKm);
        const now = new Date();

        await userModel.findByIdAndUpdate(req.user._id, {
            currentLocation: { latitude: lat, longitude: lng, updatedAt: now }
        });

        const updatedReq = await requestModel.findByIdAndUpdate(
            id,
            {
                tracking: {
                    isActive: true,
                    latitude: lat,
                    longitude: lng,
                    lastUpdatedAt: now,
                    distanceKm,
                    etaMinutes
                }
            },
            { returnDocument: 'after' }
        );

        const payload = {
            requestId: id,
            volunteerId: req.user._id,
            latitude: lat,
            longitude: lng,
            distanceKm,
            etaMinutes,
            lastUpdatedAt: now
        };

        const io = getIO();
        if (io) {
            io.to(`tracking:${id}`).emit('tracking:update', payload);
        }

        return res.status(200).send({
            "message": "Location Updated Successfully",
            "data": updatedReq.tracking
        });
    } catch (err) {
        console.error("UpdateLocation Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getRequestTracking = async (req, res) => {
    const id = req.params.id;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Request Id" });
        }
        const request = await requestModel
            .findById(id)
            .select("donorId receiverId volunteerId resourceId status pickupStatus deliveryStatus tracking")
            .populate("resourceId", "location area city")
            .populate("donorId", "location city")
            .populate("receiverId", "location city");
        if (!request) {
            return res.status(404).send({ "message": "Request Not Found" });
        }

        const userId = req.user._id.toString();
        const donorIdStr = request.donorId?._id?.toString() || request.donorId?.toString() || '';
        const receiverIdStr = request.receiverId?._id?.toString() || request.receiverId?.toString() || '';
        const volunteerIdStr = request.volunteerId?.toString() || '';

        const isParticipant =
            req.user.role === "Admin" ||
            donorIdStr === userId ||
            receiverIdStr === userId ||
            volunteerIdStr === userId;

        if (!isParticipant) {
            return res.status(403).send({ "message": "Access Denied" });
        }

        if (["Delivered", "Completed", "Cancelled", "Rejected", "Expired"].includes(request.status)) {
            return res.status(200).send({
                isActive: false,
                status: request.status,
                message: "Live tracking ended after request closure"
            });
        }

        const rawPickup = request.resourceId?.location?.latitude !== undefined
            ? request.resourceId.location
            : request.donorId?.location;
        const pickupLocation =
            rawPickup && isValidCoordinates(rawPickup.latitude, rawPickup.longitude)
                ? {
                    latitude: rawPickup.latitude,
                    longitude: rawPickup.longitude,
                    label: [request.resourceId?.area, request.resourceId?.city || request.donorId?.city].filter(Boolean).join(', ') || 'Pickup Origin'
                }
                : null;

        const rawDropoff = request.receiverId?.location;
        const dropoffLocation =
            rawDropoff && isValidCoordinates(rawDropoff.latitude, rawDropoff.longitude)
                ? {
                    latitude: rawDropoff.latitude,
                    longitude: rawDropoff.longitude,
                    label: request.receiverId?.city || 'Receiver Destination'
                }
                : null;

        const volCoord =
            request.tracking &&
            isValidCoordinates(request.tracking.latitude, request.tracking.longitude)
                ? { latitude: request.tracking.latitude, longitude: request.tracking.longitude }
                : null;

        const routeTarget = request.pickupStatus === "Picked Up" ? dropoffLocation : pickupLocation;
        const routeOrigin = volCoord || pickupLocation;
        const routeDestination = volCoord ? routeTarget : dropoffLocation;

        const straightLineDistanceKm =
            routeOrigin && routeDestination
                ? haversineDistanceKm(routeOrigin, routeDestination)
                : null;

        let roadRoute = null;
        if (routeOrigin && routeDestination) {
            roadRoute = await fetchRoadRoute(routeOrigin, routeDestination);
        }

        return res.status(200).send({
            isActive: Boolean(request.tracking?.isActive),
            status: request.status,
            pickupStatus: request.pickupStatus,
            deliveryStatus: request.deliveryStatus,
            tracking: request.tracking,
            pickupLocation,
            dropoffLocation,
            straightLineDistanceKm,
            roadRoute
        });
    } catch (err) {
        console.error("GetTracking Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = {
    createRequest,
    matchDonors,
    Request,
    receiverRequest,
    updateRequest,
    cancelRequest,
    deleteRequest,
    singleRequest,
    assignVolunteer,
    Volunteer,
    Picked,
    Delivered,
    updateVolunteerLocation,
    getRequestTracking
};
