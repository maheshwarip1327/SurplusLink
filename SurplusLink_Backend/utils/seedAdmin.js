require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const userModel = require('../models/userSchema');

async function seedAdmin() {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/SurplusLink';
    const email = String(process.env.ADMIN_EMAIL || 'admin@surpluslink.org').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
    const name = process.env.ADMIN_NAME || 'SurplusLink Admin';
    const phone = process.env.ADMIN_PHONE || '9000099999';

    if (password.length < 8) {
        throw new Error('ADMIN_PASSWORD must be at least 8 characters');
    }

    await mongoose.connect(mongoUri);
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const existing = await userModel.findOne({ email });

        if (existing) {
            existing.name = name;
            existing.role = 'Admin';
            existing.password = hashedPassword;
            existing.isVerified = true;
            existing.isActive = true;
            existing.failedLoginAttempts = 0;
            existing.lockUntil = null;
            await existing.save();
            console.log(`Admin updated successfully: ${email}`);
        } else {
            await userModel.create({
                name,
                age: 30,
                email,
                password: hashedPassword,
                role: 'Admin',
                phone,
                address: 'SurplusLink Headquarters',
                city: 'Chennai',
                state: 'Tamil Nadu',
                pincode: '600001',
                isVerified: true,
                isActive: true
            });
            console.log(`Admin created successfully: ${email}`);
        }
    } finally {
        await mongoose.disconnect();
    }
}

seedAdmin().catch((err) => {
    console.error('SeedAdmin Error:', err.message);
    process.exit(1);
});
