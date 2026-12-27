const limiter = require('express-rate-limit');

const rateLimit = limiter.rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 5,
    skip: () => process.env.DISABLE_RATE_LIMIT_FOR_TESTS === 'true',
    standardHeaders: true,
    legacyHeaders: false,
    message: { "message": "Please Try After 5 Minutes" }
});

const apiRateLimit = limiter.rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { "message": "Too Many Requests, Please Slow Down" }
});

rateLimit.apiRateLimit = apiRateLimit;
module.exports = rateLimit;
