const dns = require('dns');
const mongoose = require('mongoose');

const connectDb = async () => {
    const uri = process.env.MONGO_URI;
    try {
        await mongoose.connect(uri);
        console.log("Connected to Database");
    }
    catch (err) {
        if (err && typeof err.message === 'string' && err.message.includes('querySrv ECONNREFUSED')) {
            try {
                dns.setServers(['8.8.8.8', '1.1.1.1']);
                await mongoose.connect(uri);
                console.log("Connected to Database");
                return;
            } catch (retryErr) {
                console.log("Failed to Connect With MongoDB", retryErr.message);
                throw retryErr;
            }
        }
        console.log("Failed to Connect With MongoDB", err.message);
        throw err;
    }
};

module.exports = connectDb;
