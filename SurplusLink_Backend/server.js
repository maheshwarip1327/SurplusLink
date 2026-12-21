require('dotenv').config();

const dns = require('dns');
dns.setServers(['8.8.8.8']);

const app = require('./app');
const connectDb = require('./config/db');

const startServer = async () => {
    try {
        await connectDb();
        let port = process.env.PORT || 5000;
        app.listen(port, () => {
            console.log(`Server is Running on Port ${port}`);
        });
    }
    catch (err) {
        console.log("Server Startup Failed", err.message);
        process.exit(1);
    }
};

startServer();
