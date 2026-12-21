const jwt = require('jsonwebtoken');
const userModel = require('../models/userSchema');

const middleware = (req, res, next) => {
    let auth = req.headers.authorization;
    if (!auth || !auth.startsWith("Bearer ")) {
        return res.status(401).send({ "message": "Unauthorized User" });
    }

    let token = auth.split(" ")[1];
    if (!token) {
        return res.status(401).send({ "message": "Unauthorized User" });
    }

    jwt.verify(token, process.env.secret_key, async (err, success) => {
        if (err || !success || !success.email) {
            return res.status(401).send({ "message": "Invalid Token" });
        }
        try {
            let user = await userModel.findOne({ email: success.email });
            if (!user || !user.isActive) {
                return res.status(401).send({ "message": "User Not Found Or Inactive" });
            }
            req.user = user;
            next();
        }
        catch (err) {
            console.log(err);
            return res.status(500).send({ "message": "Server Failed To Load" });
        }
    });
};

const checkRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).send({ "message": "Access Denied" });
        }
        next();
    };
};

module.exports = { middleware, checkRole };
