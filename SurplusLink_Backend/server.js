require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');

const app = require('./app');
const connectDb = require('./config/db');
const { initSocket } = require('./config/socket');
const { startExpiryScheduler, stopExpiryScheduler } = require('./utils/expiryScheduler');
const { isSmtpConfigured } = require('./utils/mailer');
const { isCloudinaryConfigured } = require('./middlewares/upload');
const logger = require('./utils/logger');

let server = null;
let io = null;

const shutdown = async (signal) => {
    logger.info('Graceful shutdown initiated', { signal });
    stopExpiryScheduler();

    try {
        if (io) {
            await new Promise((resolve) => io.close(resolve));
        }
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
        logger.info('Shutdown completed cleanly');
        process.exit(0);
    } catch (err) {
        logger.error('Error during graceful shutdown', { error: err.message });
        process.exit(1);
    }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('uncaughtException', (err) => {
    logger.error('Uncaught Exception', { error: err.message });
    shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Promise Rejection', {
        error: reason instanceof Error ? reason.message : String(reason)
    });
});

const startServer = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error('MONGO_URI environment variable is missing');
        }
        if (!process.env.secret_key) {
            throw new Error('secret_key environment variable is missing');
        }
        if (process.env.NODE_ENV === 'production') {
            if (!process.env.CORS_ORIGIN || !process.env.CORS_ORIGIN.trim()) {
                throw new Error('CORS_ORIGIN environment variable is required in production');
            }
            if (String(process.env.secret_key).length < 16) {
                logger.warn('secret_key is shorter than 16 characters; configure a strong random secret in production');
            }
            if (!isSmtpConfigured()) {
                logger.warn('SMTP is not configured; password reset emails will not be delivered in production');
            }
            if (!isCloudinaryConfigured() && !process.env.UPLOAD_DIR) {
                logger.warn('Neither Cloudinary nor UPLOAD_DIR is configured; uploaded images will use ephemeral local storage');
            }
        }

        await connectDb();

        server = http.createServer(app);
        io = initSocket(server, app.corsOptions);
        startExpiryScheduler(60 * 1000);

        const port = process.env.PORT || 5000;
        server.listen(port, () => {
            logger.info(`Server is Running on Port ${port}`);
        });
    }
    catch (err) {
        logger.error('Server Startup Failed', { error: err.message });
        process.exit(1);
    }
};

startServer();
