const mongoose = require('mongoose');

const isValidLat = (v) => v === null || v === undefined || (typeof v === 'number' && v >= -90 && v <= 90);
const isValidLng = (v) => v === null || v === undefined || (typeof v === 'number' && v >= -180 && v <= 180);

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name Is Required"],
        minlength: [3, "Minimum Enter Atleast 3 Characters"],
        trim: true
    },
    age: {
        type: Number,
        required: [true, "Age Is Required"],
        min: [16, "Minimum Age Should Be 16"],
        max: [120, "Age Must Be Realistic"]
    },
    email: {
        type: String,
        required: [true, "Email Is Required"],
        unique: [true, "Email Already Registered"],
        trim: true,
        lowercase: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid Email Format"]
    },
    password: {
        type: String,
        required: [true, "Password Is Required"],
        minlength: [8, "Minimum Enter Atleast 8 Characters"]
    },
    role: {
        type: String,
        enum: ["Donor", "Receiver", "Volunteer", "Admin"],
        required: [true, "Role Is Required"]
    },
    address: {
        type: String,
        required: [true, "Address Is Required"],
        trim: true
    },
    city: {
        type: String,
        required: [true, "City Is Required"],
        trim: true
    },
    state: {
        type: String,
        required: [true, "State Is Required"],
        trim: true
    },
    phone: {
        type: String,
        required: [true, "Phone Number Is Required"],
        unique: [true, "Phone Number Already Registered"],
        minlength: [10, "Minimum Enter Atleast 10 Characters"],
        maxlength: [10, "Maximum Enter Only 10 Characters"],
        match: [/^\d{10}$/, "Phone Number Must Be 10 Digits"]
    },
    pincode: {
        type: String,
        required: [true, "Pincode Is Required"],
        trim: true,
        match: [/^[A-Za-z0-9\-\s]{4,10}$/, "Invalid Pincode Format"]
    },
    profileImage: {
        type: String,
        default: "",
        trim: true
    },
    location: {
        latitude: {
            type: Number,
            validate: { validator: isValidLat, message: "Latitude must be between -90 and 90" }
        },
        longitude: {
            type: Number,
            validate: { validator: isValidLng, message: "Longitude must be between -180 and 180" }
        }
    },
    currentLocation: {
        latitude: {
            type: Number,
            validate: { validator: isValidLat, message: "Latitude must be between -90 and 90" }
        },
        longitude: {
            type: Number,
            validate: { validator: isValidLng, message: "Longitude must be between -180 and 180" }
        },
        updatedAt: {
            type: Date,
            default: null
        }
    },
    // Volunteer availability & capacity
    isAvailable: {
        type: Boolean,
        default: true
    },
    maxActiveDeliveries: {
        type: Number,
        default: 3,
        min: [1, "Max active deliveries must be at least 1"]
    },
    activeAssignmentsCount: {
        type: Number,
        default: 0,
        min: [0, "Active assignments count cannot be negative"]
    },
    // Password reset & login attempt protection (never returned by default)
    resetPasswordTokenHash: {
        type: String,
        default: null,
        select: false
    },
    resetPasswordExpiresAt: {
        type: Date,
        default: null,
        select: false
    },
    failedLoginAttempts: {
        type: Number,
        default: 0,
        select: false
    },
    lockUntil: {
        type: Date,
        default: null,
        select: false
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

userSchema.index({ role: 1, isActive: 1, isVerified: 1, isAvailable: 1 });
userSchema.index({ city: 1, role: 1 });

const userModel = mongoose.model("users", userSchema);
module.exports = userModel;
