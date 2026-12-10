const express = require('express');
const router = express.Router();
const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const { Picked, Delivered } = require('../controllers/requestControllers');

router.patch('/volunteer/requests/:id/pickup', middleware, checkRole('Volunteer'), Picked);
router.patch('/volunteer/requests/:id/delivery', middleware, checkRole('Volunteer'), Delivered);

module.exports = router;
