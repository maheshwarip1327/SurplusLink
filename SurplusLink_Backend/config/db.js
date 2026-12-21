const mongoose = require('mongoose');

const connectDb = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to Database");
    }
    catch (err) {
        console.log("Failed to Connect With MongoDB", err.message);
        throw err;
    }
};

module.exports = connectDb;
