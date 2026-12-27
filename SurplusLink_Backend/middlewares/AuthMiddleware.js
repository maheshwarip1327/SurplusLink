const jwt = require('jsonwebtoken');
const userModel = require('../models/userSchema');

const middleware = (req, res, next) => {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith("Bearer ")) {
        return res.status(401).send({ "message": "Unauthorized User" });
    }

    const token = auth.split(" ")[1];
    if (!token) {
        return res.status(401).send({ "message": "Unauthorized User" });
    }

    jwt.verify(token, process.env.secret_key, async (err, decoded) => {
        if (err || !decoded || (!decoded.id && !decoded.email)) {
            return res.status(401).send({ "message": "Invalid Token" });
        }
        try {
            const user = decoded.id
                ? await userModel.findById(decoded.id).select("-password")
                : await userModel.findOne({ email: decoded.email }).select("-password");

            if (!user || !user.isActive) {
                return res.status(401).send({ "message": "User Not Found Or Inactive" });
            }
            req.user = user;
            return next();
        }
        catch (dbErr) {
            console.error("AuthMiddleware Error:", dbErr.message);
            return res.status(500).send({ "message": "Server Failed To Load" });
        }
    });
};

const checkRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        return next();
    };
};

module.exports = { middleware, checkRole };
