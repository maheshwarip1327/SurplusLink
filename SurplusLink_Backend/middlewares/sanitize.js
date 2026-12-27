// Strips MongoDB query operator keys (starting with '$' or containing '.')
// to prevent NoSQL operator injection while preserving normal payloads.
function stripUnsafeKeys(value) {
    if (Array.isArray(value)) {
        return value.map(stripUnsafeKeys);
    }
    if (value && typeof value === 'object' && !(value instanceof Date)) {
        const clean = {};
        for (const [k, v] of Object.entries(value)) {
            if (k.startsWith('$') || k.includes('.')) {
                continue;
            }
            clean[k] = stripUnsafeKeys(v);
        }
        return clean;
    }
    return value;
}

function sanitizeMiddleware(req, res, next) {
    if (req.body && typeof req.body === 'object') {
        req.body = stripUnsafeKeys(req.body);
    }
    if (req.query && typeof req.query === 'object') {
        const cleanedQuery = stripUnsafeKeys(req.query);
        for (const key of Object.keys(req.query)) {
            delete req.query[key];
        }
        Object.assign(req.query, cleanedQuery);
    }
    if (req.params && typeof req.params === 'object') {
        const cleanedParams = stripUnsafeKeys(req.params);
        for (const key of Object.keys(req.params)) {
            req.params[key] = cleanedParams[key];
        }
    }
    next();
}

function rejectUnexpectedFields(allowedFields) {
    return (req, res, next) => {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).send({ "message": "Invalid Request Body" });
        }
        const unexpected = Object.keys(req.body).filter((k) => !allowedFields.includes(k));
        if (unexpected.length > 0) {
            return res.status(400).send({
                "message": `Unexpected Fields Not Allowed: ${unexpected.join(', ')}`
            });
        }
        return next();
    };
}

module.exports = {
    stripUnsafeKeys,
    sanitizeMiddleware,
    rejectUnexpectedFields
};
