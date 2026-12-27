const express = require('express');
const router = express.Router();
const {
    Register,
    Login,
    refreshToken,
    forgotPassword,
    resetPassword,
    getProfile,
    updateProfile,
    uploadProfileImage,
    changePassword
} = require('../controllers/userControllers');
const rateLimit = require('../middlewares/ratelimiter');
const { middleware } = require('../middlewares/AuthMiddleware');
const { rejectUnexpectedFields } = require('../middlewares/sanitize');
const { uploadImage } = require('../middlewares/upload');

const REGISTER_FIELDS = [
    'name', 'age', 'email', 'password', 'role',
    'address', 'city', 'state', 'phone', 'pincode',
    'profileImage', 'location'
];

router.post('/register', rateLimit, rejectUnexpectedFields(REGISTER_FIELDS), Register);
router.post('/login', rateLimit, rejectUnexpectedFields(['email', 'password']), Login);
router.post('/refresh-token', middleware, refreshToken);
router.post('/forgot-password', rateLimit, rejectUnexpectedFields(['email']), forgotPassword);
router.post('/reset-password', rateLimit, rejectUnexpectedFields(['token', 'newPassword']), resetPassword);

router.get('/me', middleware, getProfile);
router.get('/profile', middleware, getProfile);
router.patch('/me', middleware, updateProfile);
router.patch('/profile', middleware, updateProfile);
router.patch('/profile/image', middleware, uploadImage.single('image'), uploadProfileImage);
router.patch('/change-password', middleware, rejectUnexpectedFields(['currentPassword', 'newPassword']), changePassword);

module.exports = router;
