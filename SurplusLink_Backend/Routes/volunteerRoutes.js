const express = require('express');
const router = express.Router();

const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const { updateVolunteerAvailability } = require('../controllers/userControllers');
const { Picked, Delivered, updateVolunteerLocation } = require('../controllers/requestControllers');

router.patch('/availability', middleware, checkRole('Volunteer'), updateVolunteerAvailability);
router.patch('/requests/:id/pickup', middleware, checkRole('Volunteer'), Picked);
router.patch('/requests/:id/delivery', middleware, checkRole('Volunteer'), Delivered);
router.patch('/requests/:id/location', middleware, checkRole('Volunteer'), updateVolunteerLocation);

module.exports = router;
