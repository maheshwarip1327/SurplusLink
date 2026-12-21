const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userSchema');

const Register = async (req, res) => {
    let userData = req.body;
    try {
        let allowedRoles = ["Donor", "Receiver", "Volunteer"];
        if (!allowedRoles.includes(userData.role)) {
            return res.status(400).send({ "message": "Invalid Registration Role" });
        }
        let password = userData.password;
        if (!password || password.length < 8) {
            return res.status(400).send({ "message": "Password Must Be At Least 8 Characters" });
        }
        delete userData.isVerified;
        delete userData.isActive;
        userData.password = await bcrypt.hash(password, 10);
        userData.isVerified = false;
        userData.isActive = true;
        let data = await userModel.create(userData);
        res.status(201).send({ "message": "User Created Successfully" });
    }
    catch (err) {
        console.log(err);
        if (err.code === 11000) {
            return res.status(409).send({ "message": "Email Or Phone Number Already Registered" });
        }
        if (err.name === "ValidationError") {
            return res.status(400).send({ "message": err.message });
        }
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const Login = async (req, res) => {
    let userData = req.body;
    try {
        let data = await userModel.findOne({ email: userData.email });
        if (!data) {
            return res.status(404).send({ "message": "User Not Found" });
        }
        if (!data.isActive) {
            return res.status(403).send({ "message": "User Account Is Inactive" });
        }
        let success = await bcrypt.compare(userData.password || "", data.password);
        if (!success) {
            return res.status(401).send({ "message": "Incorrect Password" });
        }
        let token = jwt.sign({ id: data._id, role: data.role, email: data.email }, process.env.secret_key, { expiresIn: "7d" });
        res.status(200).send({ "message": "User Login Sucessful", "Token": token });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const activeUser = async (req, res) => {
    let id = req.params.id;
    let active = req.body.isActive;
    try {
        if (typeof active !== "boolean") {
            return res.status(400).send({ "message": "Invalid Active Status" });
        }
        let data = await userModel.findByIdAndUpdate(id, { isActive: active }, { new: true, runValidators: true }).select("-password");
        if (!data) {
            return res.status(404).send({ "message": "User Not Found" });
        }
        res.status(200).send({ "message": "User Active Status Updated" });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

const verifyUser = async (req, res) => {
    let id = req.params.id;
    let isVerified = req.body.isVerified;
    try {
        if (typeof isVerified !== "boolean") {
            return res.status(400).send({ "message": "Invalid Verification Value" });
        }
        let data = await userModel.findByIdAndUpdate(id, { isVerified: isVerified }, { new: true, runValidators: true }).select("-password");
        if (!data) {
            return res.status(404).send({ "message": "User Not Found" });
        }
        res.status(200).send({ "message": "User Verification Updated" });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({ "message": "Server Failed To Load" });
    }
};

module.exports = { Login, Register, activeUser, verifyUser };
