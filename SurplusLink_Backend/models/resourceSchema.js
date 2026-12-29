const mongoose = require('mongoose');

const isValidLat = (v) => v === null || v === undefined || (typeof v === 'number' && v >= -90 && v <= 90);
const isValidLng = (v) => v === null || v === undefined || (typeof v === 'number' && v >= -180 && v <= 180);

const resourceSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "Title Is Required"],
        minlength: [3, "Minimum Enter Atleast 3 Characters"],
        trim: true
    },
    description: {
        type: String,
        required: [true, "Description Is Required"],
        trim: true
    },
    category: {
        type: String,
        required: [true, "Category Is Required"],
        enum: ["Food", "Clothes", "Books", "Educational Supplies", "Household Essentials", "Others"]
    },
    // Preserved for backward compatibility; kept synced with availableQuantity
    quantity: {
        type: Number,
        required: [true, "Quantity Is Required"],
        min: [0, "Quantity Cannot Be Negative"]
    },
    totalQuantity: {
        type: Number,
        min: [1, "Total Quantity Must Be At Least 1"]
    },
    availableQuantity: {
        type: Number,
        min: [0, "Available Quantity Cannot Be Negative"]
    },
    reservedQuantity: {
        type: Number,
        default: 0,
        min: [0, "Reserved Quantity Cannot Be Negative"]
    },
    expiredQuantity: {
        type: Number,
        default: 0,
        min: [0, "Expired Quantity Cannot Be Negative"]
    },
    unit: {
        type: String,
        enum: ["Kg", "Grams", "Litres", "Packets", "Packs", "Pieces", "Pairs", "Dozen", "Sets", "Boxes", "Bottles", "Bundles", "Notebooks", "Books", "Kits"],
        required: [true, "Unit Is Required"]
    },
    image: {
        type: String,
        default: "",
        trim: true
    },
    district: {
        type: String,
        required: [true, "District Is Required"],
        trim: true
    },
    city: {
        type: String,
        required: [true, "City Is Required"],
        trim: true
    },
    area: {
        type: String,
        required: [true, "Area Is Required"],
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
    expiryDate: {
        type: Date,
        default: null
    },
    status: {
        type: String,
        enum: ["Available", "Reserved", "Completed", "Expired"],
        default: "Available"
    },
    verificationStatus: {
        type: String,
        enum: ["Pending", "Verified", "Rejected"],
        default: "Pending"
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isArchived: {
        type: Boolean,
        default: false
    },
    archivedAt: {
        type: Date,
        default: null
    },
    donorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: [true, "Donor Id Is Required"]
    }
}, { timestamps: true });

resourceSchema.pre('validate', function syncQuantities() {
    if (this.isNew) {
        if (this.totalQuantity === undefined || this.totalQuantity === null) {
            this.totalQuantity = this.quantity;
        }
        if (this.availableQuantity === undefined || this.availableQuantity === null) {
            this.availableQuantity = this.quantity;
        }
        if (this.reservedQuantity === undefined || this.reservedQuantity === null) {
            this.reservedQuantity = 0;
        }
        if (this.quantity < 1) {
            this.invalidate('quantity', 'Quantity Must Be At Least 1');
        }
    } else if (this.availableQuantity !== undefined && this.availableQuantity !== null) {
        this.quantity = this.availableQuantity;
    }
});

resourceSchema.index({ verificationStatus: 1, status: 1, isActive: 1, createdAt: -1 });
resourceSchema.index({ donorId: 1, status: 1, createdAt: -1 });
resourceSchema.index({ category: 1, city: 1, status: 1 });
resourceSchema.index({ expiryDate: 1 });
resourceSchema.index({ title: 'text', description: 'text' });

const resourceModel = mongoose.model("resources", resourceSchema);
module.exports = resourceModel;
