const express = require('express');
const router = express.Router();
const { Register, Login } = require('../controllers/userControllers');
const rateLimit = require('../middlewares/ratelimiter');

router.post('/register', rateLimit, Register);
router.post('/login', rateLimit, Login);

module.exports = router;
