const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const mongoose = require('mongoose');
const userModel = require('../models/userSchema');
const resourceModel = require('../models/resourceSchema');
const requestModel = require('../models/requestSchema');
const auditLogModel = require('../models/auditLogSchema');
const { isValidCoordinates } = require('../utils/geo');
const { recordAuditLog } = require('../utils/auditLog');
const { notifyAdmins, notifyUsers } = require('../utils/notifications');
const { deleteLocalImageIfOwned, persistUploadedImage } = require('../middlewares/upload');
const { isSmtpConfigured, sendPasswordResetEmail } = require('../utils/mailer');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

const sanitizeUser = (userDoc) => {
    if (!userDoc) return null;
    const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
    delete obj.password;
    delete obj.resetPasswordTokenHash;
    delete obj.resetPasswordExpiresAt;
    delete obj.failedLoginAttempts;
    delete obj.lockUntil;
    return obj;
};

const Register = async (req, res) => {
    const userData = { ...req.body };
    try {
        const allowedRoles = ["Donor", "Receiver", "Volunteer"];
        if (!allowedRoles.includes(userData.role)) {
            return res.status(400).send({ "message": "Invalid Registration Role" });
        }
        const password = userData.password;
        if (!password || typeof password !== 'string' || password.length < 8) {
            return res.status(400).send({ "message": "Password Must Be At Least 8 Characters" });
        }

        if (userData.location && (userData.location.latitude !== undefined || userData.location.longitude !== undefined)) {
            const lat = Number(userData.location.latitude);
            const lng = Number(userData.location.longitude);
            if (!isValidCoordinates(lat, lng)) {
                return res.status(400).send({ "message": "Invalid Location Coordinates" });
            }
            userData.location = { latitude: lat, longitude: lng };
        } else {
            delete userData.location;
        }

        delete userData.isVerified;
        delete userData.isActive;
        delete userData.currentLocation;
        delete userData.activeAssignmentsCount;
        delete userData.maxActiveDeliveries;
        delete userData.resetPasswordTokenHash;
        delete userData.resetPasswordExpiresAt;
        delete userData.failedLoginAttempts;
        delete userData.lockUntil;

        userData.password = await bcrypt.hash(password, 10);
        userData.isVerified = false;
        userData.isActive = true;

        await userModel.create(userData);
        return res.status(201).send({ "message": "User Created Successfully" });
    }
    catch (err) {
        if (err.code === 11000) {
            return res.status(409).send({ "message": "Email Or Phone Number Already Registered" });
        }
        if (err.name === "ValidationError") {
            return res.status(400).send({ "message": err.message });
        }
        console.error("Register Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Login = async (req, res) => {
    const { email, password } = req.body || {};
    try {
        if (!email || !password) {
            return res.status(400).send({ "message": "Email And Password Are Required" });
        }
        const normalizedEmail = String(email).trim().toLowerCase();
        const data = await userModel
            .findOne({ email: normalizedEmail })
            .select("+password +failedLoginAttempts +lockUntil");

        if (!data) {
            return res.status(404).send({ "message": "User Not Found" });
        }
        if (!data.isActive) {
            return res.status(403).send({ "message": "User Account Is Inactive" });
        }
        if (data.lockUntil && data.lockUntil > new Date()) {
            return res.status(423).send({ "message": "Account Temporarily Locked Due To Failed Login Attempts" });
        }

        const success = await bcrypt.compare(String(password), data.password);
        if (!success) {
            const nextAttempts = (data.failedLoginAttempts || 0) + 1;
            const update = { failedLoginAttempts: nextAttempts };
            if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
                update.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
            }
            await userModel.findByIdAndUpdate(data._id, update);
            return res.status(401).send({ "message": "Incorrect Password" });
        }

        if ((data.failedLoginAttempts || 0) > 0 || data.lockUntil) {
            await userModel.findByIdAndUpdate(data._id, { failedLoginAttempts: 0, lockUntil: null });
        }

        const token = jwt.sign(
            { id: data._id, role: data.role, email: data.email },
            process.env.secret_key,
            { expiresIn: "7d" }
        );
        return res.status(200).send({
            "message": "User Login Sucessful",
            "Token": token,
            "user": sanitizeUser(data)
        });
    }
    catch (err) {
        console.error("Login Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const refreshToken = async (req, res) => {
    try {
        const token = jwt.sign(
            { id: req.user._id, role: req.user.role, email: req.user.email },
            process.env.secret_key,
            { expiresIn: "7d" }
        );
        return res.status(200).send({
            "message": "Token Refreshed Successfully",
            "Token": token
        });
    } catch (err) {
        console.error("RefreshToken Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        if (!email) {
            return res.status(400).send({ "message": "Email Is Required" });
        }

        if (!isSmtpConfigured()) {
            return res.status(503).send({
                "message": "Password reset email service is not configured. Please contact an administrator.",
                "emailSent": false,
                "reason": "SMTP_NOT_CONFIGURED"
            });
        }

        const user = await userModel.findOne({ email, isActive: true });
        if (user) {
            const rawToken = crypto.randomBytes(32).toString('hex');
            const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
            await userModel.findByIdAndUpdate(user._id, {
                resetPasswordTokenHash: tokenHash,
                resetPasswordExpiresAt: new Date(Date.now() + 15 * 60 * 1000)
            });
            const delivery = await sendPasswordResetEmail({
                to: user.email,
                name: user.name,
                resetToken: rawToken
            });
            if (!delivery || !delivery.sent) {
                await userModel.findByIdAndUpdate(user._id, {
                    resetPasswordTokenHash: null,
                    resetPasswordExpiresAt: null
                });
                return res.status(502).send({
                    "message": "Unable to deliver password reset email right now. Please try again later.",
                    "emailSent": false,
                    "reason": delivery?.reason || "SMTP_DELIVERY_FAILED"
                });
            }
        }

        return res.status(200).send({
            "message": "If an active account exists for that email, a password reset link has been sent.",
            "emailSent": true
        });
    } catch (err) {
        console.error("ForgotPassword Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body || {};
        if (!token || !newPassword) {
            return res.status(400).send({ "message": "Reset Token And New Password Are Required" });
        }
        if (typeof newPassword !== 'string' || newPassword.length < 8) {
            return res.status(400).send({ "message": "New Password Must Be At Least 8 Characters" });
        }

        const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Atomic single-use token consumption prevents concurrent token reuse
        const updatedUser = await userModel.findOneAndUpdate(
            {
                resetPasswordTokenHash: tokenHash,
                resetPasswordExpiresAt: { $gt: new Date() },
                isActive: true
            },
            {
                $set: {
                    password: hashedPassword,
                    resetPasswordTokenHash: null,
                    resetPasswordExpiresAt: null,
                    failedLoginAttempts: 0,
                    lockUntil: null
                }
            },
            { returnDocument: 'after' }
        );

        if (!updatedUser) {
            return res.status(400).send({ "message": "Invalid Or Expired Reset Token" });
        }

        return res.status(200).send({ "message": "Password Reset Successfully" });
    } catch (err) {
        console.error("ResetPassword Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getProfile = async (req, res) => {
    try {
        return res.status(200).send(sanitizeUser(req.user));
    } catch (err) {
        console.error("GetProfile Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateProfile = async (req, res) => {
    try {
        const allowedFields = ["name", "age", "phone", "address", "city", "state", "pincode", "profileImage"];
        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (req.body.location !== undefined) {
            if (req.body.location === null) {
                updates.location = undefined;
            } else {
                const lat = Number(req.body.location.latitude);
                const lng = Number(req.body.location.longitude);
                if (!isValidCoordinates(lat, lng)) {
                    return res.status(400).send({ "message": "Invalid Location Coordinates" });
                }
                updates.location = { latitude: lat, longitude: lng };
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).send({ "message": "No Valid Profile Fields Provided" });
        }

        const updated = await userModel
            .findByIdAndUpdate(req.user._id, updates, { returnDocument: 'after', runValidators: true })
            .select("-password");

        return res.status(200).send({
            "message": "Profile Updated Successfully",
            "data": sanitizeUser(updated)
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).send({ "message": "Phone Number Already Registered" });
        }
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).send({ "message": err.message });
        }
        console.error("UpdateProfile Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const uploadProfileImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).send({ "message": "Image File Is Required" });
        }
        const newUrl = await persistUploadedImage(req.file);
        const oldUrl = req.user.profileImage;

        const updated = await userModel
            .findByIdAndUpdate(req.user._id, { profileImage: newUrl }, { returnDocument: 'after' })
            .select("-password");

        deleteLocalImageIfOwned(oldUrl);

        return res.status(200).send({
            "message": "Profile Image Updated Successfully",
            "data": sanitizeUser(updated)
        });
    } catch (err) {
        if (err.statusCode === 400) {
            return res.status(400).send({ "message": err.message });
        }
        console.error("UploadProfileImage Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};
        if (!currentPassword || !newPassword) {
            return res.status(400).send({ "message": "Current And New Password Are Required" });
        }
        if (typeof newPassword !== 'string' || newPassword.length < 8) {
            return res.status(400).send({ "message": "New Password Must Be At Least 8 Characters" });
        }

        const user = await userModel.findById(req.user._id).select('+password');
        if (!user) {
            return res.status(404).send({ "message": "User Not Found" });
        }

        const matches = await bcrypt.compare(String(currentPassword), user.password);
        if (!matches) {
            return res.status(401).send({ "message": "Current Password Is Incorrect" });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        return res.status(200).send({ "message": "Password Changed Successfully" });
    } catch (err) {
        console.error("ChangePassword Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const updateVolunteerAvailability = async (req, res) => {
    try {
        const { isAvailable } = req.body || {};
        if (typeof isAvailable !== 'boolean') {
            return res.status(400).send({ "message": "isAvailable Boolean Is Required" });
        }
        const updated = await userModel
            .findByIdAndUpdate(req.user._id, { isAvailable }, { returnDocument: 'after' })
            .select("-password");

        return res.status(200).send({
            "message": "Volunteer Availability Updated",
            "data": sanitizeUser(updated)
        });
    } catch (err) {
        console.error("UpdateVolunteerAvailability Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const adminUpdateVolunteerAvailability = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid Volunteer Id" });
        }
        const volunteer = await userModel.findOne({ _id: id, role: "Volunteer" });
        if (!volunteer) {
            return res.status(404).send({ "message": "Volunteer Not Found" });
        }

        const updates = {};
        if (req.body.isAvailable !== undefined) {
            if (typeof req.body.isAvailable !== 'boolean') {
                return res.status(400).send({ "message": "Invalid isAvailable Value" });
            }
            updates.isAvailable = req.body.isAvailable;
        }
        if (req.body.maxActiveDeliveries !== undefined) {
            const max = Number(req.body.maxActiveDeliveries);
            if (!Number.isFinite(max) || max < 1) {
                return res.status(400).send({ "message": "maxActiveDeliveries Must Be At Least 1" });
            }
            updates.maxActiveDeliveries = max;
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).send({ "message": "No Valid Availability Fields Provided" });
        }

        const prev = { isAvailable: volunteer.isAvailable, maxActiveDeliveries: volunteer.maxActiveDeliveries };
        const updated = await userModel.findByIdAndUpdate(id, updates, { returnDocument: 'after' }).select("-password");

        await recordAuditLog({
            adminId: req.user._id,
            action: "VOLUNTEER_AVAILABILITY_UPDATED",
            targetEntity: "User",
            targetId: volunteer._id,
            previousValue: prev,
            newValue: updates
        });

        return res.status(200).send({
            "message": "Volunteer Availability Updated",
            "data": sanitizeUser(updated)
        });
    } catch (err) {
        console.error("AdminVolunteerAvailability Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getAllUsers = async (req, res) => {
    try {
        const { role, isActive, isVerified, isAvailable, search } = req.query;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const filter = {};
        if (role && ["Donor", "Receiver", "Volunteer", "Admin"].includes(role)) {
            filter.role = role;
        }
        if (isActive === 'true' || isActive === 'false') {
            filter.isActive = isActive === 'true';
        }
        if (isVerified === 'true' || isVerified === 'false') {
            filter.isVerified = isVerified === 'true';
        }
        if (isAvailable === 'true' || isAvailable === 'false') {
            filter.isAvailable = isAvailable === 'true';
        }
        if (search && String(search).trim()) {
            const safeRegex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [
                { name: safeRegex },
                { email: safeRegex },
                { phone: safeRegex },
                { city: safeRegex }
            ];
        }

        const [users, total] = await Promise.all([
            userModel
                .find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            userModel.countDocuments(filter)
        ]);

        return res.status(200).send({
            data: users,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1
            }
        });
    } catch (err) {
        console.error("GetAllUsers Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getUserById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid User Id" });
        }
        const user = await userModel.findById(id).select("-password").lean();
        if (!user) {
            return res.status(404).send({ "message": "User Not Found" });
        }
        return res.status(200).send(user);
    } catch (err) {
        console.error("GetUserById Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const activeUser = async (req, res) => {
    const id = req.params.id;
    const active = req.body.isActive;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid User Id" });
        }
        if (typeof active !== "boolean") {
            return res.status(400).send({ "message": "Invalid Active Status" });
        }
        if (req.user._id.toString() === id) {
            return res.status(400).send({ "message": "Admins Cannot Modify Their Own Active Status" });
        }
        const existing = await userModel.findById(id).select("isActive role name");
        if (!existing) {
            return res.status(404).send({ "message": "User Not Found" });
        }
        const updateDoc = { isActive: active };
        if (active === false && existing.role === "Volunteer") {
            updateDoc.isAvailable = false;
        }
        const data = await userModel
            .findByIdAndUpdate(id, updateDoc, { returnDocument: 'after', runValidators: true })
            .select("-password");

        // Cascading cleanup on deactivation to avoid orphaned/stale public state
        if (active === false) {
            if (existing.role === "Donor") {
                const unreservedResources = await resourceModel
                    .find({ donorId: existing._id, status: "Available", reservedQuantity: 0, isActive: true })
                    .select("_id title");

                if (unreservedResources.length > 0) {
                    const resIds = unreservedResources.map((r) => r._id);
                    await resourceModel.updateMany({ _id: { $in: resIds } }, { $set: { isActive: false } });

                    const pendingReqs = await requestModel
                        .find({ resourceId: { $in: resIds }, status: "Pending" })
                        .select("_id receiverId");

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
                                        note: "Donor account deactivated by Admin"
                                    }
                                }
                            }
                        );
                        await notifyUsers({
                            recipientIds: pendingReqs.map((r) => r.receiverId),
                            type: 'REQUEST_CANCELLED',
                            title: 'Request Cancelled',
                            message: `Donor "${existing.name}" was deactivated before request acceptance.`
                        });
                    }
                }
            } else if (existing.role === "Volunteer") {
                const activeDeliveries = await requestModel.countDocuments({
                    volunteerId: existing._id,
                    status: { $in: ["Volunteer Assigned", "Picked Up"] }
                });
                if (activeDeliveries > 0) {
                    await notifyAdmins({
                        type: 'ADMIN_ALERT',
                        title: 'Deactivated Volunteer Has Active Deliveries',
                        message: `Volunteer "${existing.name}" was deactivated while assigned to ${activeDeliveries} active delivery(s). Please reassign.`
                    });
                }
            } else if (existing.role === "Receiver") {
                await requestModel.updateMany(
                    { receiverId: existing._id, status: "Pending" },
                    {
                        $set: { status: "Cancelled", cancelledAt: new Date() },
                        $push: {
                            statusHistory: {
                                status: "Cancelled",
                                changedBy: req.user._id,
                                role: req.user.role,
                                note: "Receiver account deactivated by Admin"
                            }
                        }
                    }
                );
            }
        }

        await recordAuditLog({
            adminId: req.user._id,
            action: active ? "USER_ACTIVATED" : "USER_DEACTIVATED",
            targetEntity: "User",
            targetId: existing._id,
            previousValue: { isActive: existing.isActive },
            newValue: { isActive: active }
        });

        return res.status(200).send({ "message": "User Active Status Updated", "data": sanitizeUser(data) });
    }
    catch (err) {
        console.error("ActiveUser Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const verifyUser = async (req, res) => {
    const id = req.params.id;
    const isVerified = req.body.isVerified;
    try {
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).send({ "message": "Invalid User Id" });
        }
        if (typeof isVerified !== "boolean") {
            return res.status(400).send({ "message": "Invalid Verification Value" });
        }
        if (req.user._id.toString() === id) {
            return res.status(400).send({ "message": "Admins Cannot Modify Their Own Verification Status" });
        }
        const existing = await userModel.findById(id).select("isVerified role");
        if (!existing) {
            return res.status(404).send({ "message": "User Not Found" });
        }
        const data = await userModel
            .findByIdAndUpdate(id, { isVerified: isVerified }, { returnDocument: 'after', runValidators: true })
            .select("-password");

        await recordAuditLog({
            adminId: req.user._id,
            action: isVerified ? "USER_VERIFIED" : "USER_UNVERIFIED",
            targetEntity: "User",
            targetId: existing._id,
            previousValue: { isVerified: existing.isVerified },
            newValue: { isVerified }
        });

        return res.status(200).send({ "message": "User Verification Updated", "data": sanitizeUser(data) });
    }
    catch (err) {
        console.error("VerifyUser Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const getAuditLogs = async (req, res) => {
    try {
        const { action, targetEntity, adminId } = req.query;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));

        const filter = {};
        if (action) filter.action = String(action).trim();
        if (targetEntity && ["User", "Resource", "Request", "Report"].includes(targetEntity)) {
            filter.targetEntity = targetEntity;
        }
        if (adminId && mongoose.isValidObjectId(adminId)) {
            filter.adminId = adminId;
        }

        const [logs, total] = await Promise.all([
            auditLogModel
                .find(filter)
                .populate("adminId", "name email role")
                .sort({ timestamp: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            auditLogModel.countDocuments(filter)
        ]);

        return res.status(200).send({
            data: logs,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit) || 1
            }
        });
    } catch (err) {
        console.error("GetAuditLogs Error:", err.message);
        return res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = {
    Login,
    Register,
    refreshToken,
    forgotPassword,
    resetPassword,
    getProfile,
    updateProfile,
    uploadProfileImage,
    changePassword,
    updateVolunteerAvailability,
    adminUpdateVolunteerAvailability,
    getAllUsers,
    getUserById,
    activeUser,
    verifyUser,
    getAuditLogs
};
