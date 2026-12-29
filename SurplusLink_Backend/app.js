const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const mongoose = require('mongoose');

const rateLimit = require('./middlewares/ratelimiter');
const { sanitizeMiddleware } = require('./middlewares/sanitize');
const { UPLOAD_DIR } = require('./middlewares/upload');
const logger = require('./utils/logger');
const userRoutes = require('./Routes/userRoutes');
const resourceRoutes = require('./Routes/resourceRoutes');
const requestRoutes = require('./Routes/requestRoutes');
const adminRoutes = require('./Routes/adminRoutes');
const volunteerRoutes = require('./Routes/volunteerRoutes');
const reportRoutes = require('./Routes/reportRoutes');
const notificationRoutes = require('./Routes/notificationRoutes');
const analyticsRoutes = require('./Routes/analyticsRoutes');

const buildCorsOptions = () => {
    const raw = process.env.CORS_ORIGIN || '';
    const allowedOrigins = raw
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean);

    return {
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            const normalizedOrigin = origin.trim().replace(/\/+$/, '');
            if (allowedOrigins.length > 0) {
                if (allowedOrigins.includes(normalizedOrigin)) return callback(null, true);
                return callback(new Error('Not allowed by CORS'));
            }
            if (process.env.NODE_ENV === 'production') {
                return callback(new Error('CORS_ORIGIN is not configured in production'));
            }
            return callback(null, true);
        },
        credentials: true
    };
};

const app = express();
const corsOptions = buildCorsOptions();

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(corsOptions));
app.use(sanitizeMiddleware);
app.use('/api', rateLimit.apiRateLimit);

// Serve validated uploaded images safely (supports UPLOAD_DIR / Render Persistent Disk)
app.use('/uploads/images', express.static(UPLOAD_DIR));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health & Readiness Endpoints (no sensitive infra details exposed)
app.get('/api/health', (req, res) => {
    res.status(200).send({ status: 'ok', uptimeSeconds: Math.floor(process.uptime()) });
});

app.get('/api/health/ready', (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    if (!dbReady) {
        return res.status(503).send({ status: 'not_ready', database: 'disconnected' });
    }
    return res.status(200).send({ status: 'ready', database: 'connected' });
});

// Routes
app.use('/api/users', userRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/volunteer', volunteerRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);

// Home Route
app.get('/', (req, res) => {
    res.status(200).send({ "message": "SurplusLink Backend Is Running" });
});

// Handling Invalid Routes
app.use((req, res) => {
    res.status(404).send({ "message": "Route Not Found" });
});

// Centralized Error Handler (malformed JSON, Multer file errors, CORS errors, unexpected errors)
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).send({ "message": "Invalid JSON Payload" });
    }
    if (err.name === 'MulterError') {
        return res.status(400).send({ "message": err.message || "File Upload Error" });
    }
    if (err.message && (err.message.includes('Images Are Allowed') || err.message.includes('Unsupported Image Type'))) {
        return res.status(400).send({ "message": err.message });
    }
    if (err.message && err.message.includes('CORS')) {
        return res.status(403).send({ "message": err.message });
    }
    logger.error("Unhandled Request Error", {
        error: err.message,
        ...(process.env.NODE_ENV !== 'production' ? { stack: err.stack } : {})
    });
    return res.status(500).send({ "message": "Server Failed To Load" });
});

app.corsOptions = corsOptions;
module.exports = app;
