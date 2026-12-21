const express = require('express');
const router = express.Router();

const { middleware, checkRole } = require('../middlewares/AuthMiddleware');

const { verifyUser, activeUser } = require('../controllers/userControllers');
const { verifyResource } = require('../controllers/resourceControllers');
const { assignVolunteer } = require('../controllers/requestControllers');
const { getReports, updateReport } = require('../controllers/reportControllers');

router.patch('/users/:id/verify', middleware, checkRole('Admin'), verifyUser);
router.patch('/users/:id/active', middleware, checkRole('Admin'), activeUser);
router.patch('/resources/:id/verify', middleware, checkRole('Admin'), verifyResource);
router.patch('/requests/:id/assign/:volunteerId', middleware, checkRole('Admin'), assignVolunteer);
router.get('/reports', middleware, checkRole('Admin'), getReports);
router.patch('/reports/:id', middleware, checkRole('Admin'), updateReport);

module.exports = router;
