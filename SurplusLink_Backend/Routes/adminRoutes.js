const express = require('express');
const router = express.Router();

const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const {
    getAllUsers,
    getUserById,
    verifyUser,
    activeUser,
    adminUpdateVolunteerAvailability,
    getAuditLogs
} = require('../controllers/userControllers');
const { verifyResource } = require('../controllers/resourceControllers');
const { assignVolunteer } = require('../controllers/requestControllers');
const { getReports, updateReport } = require('../controllers/reportControllers');
const { getAdminAnalytics } = require('../controllers/analyticsControllers');

router.get('/analytics', middleware, checkRole('Admin'), getAdminAnalytics);

router.get('/users', middleware, checkRole('Admin'), getAllUsers);
router.get('/users/:id', middleware, checkRole('Admin'), getUserById);
router.patch('/users/:id/verify', middleware, checkRole('Admin'), verifyUser);
router.patch('/users/:id/active', middleware, checkRole('Admin'), activeUser);
router.patch('/users/:id/availability', middleware, checkRole('Admin'), adminUpdateVolunteerAvailability);

router.patch('/resources/:id/verify', middleware, checkRole('Admin'), verifyResource);
router.patch('/requests/:id/assign/:volunteerId', middleware, checkRole('Admin'), assignVolunteer);

router.get('/reports', middleware, checkRole('Admin'), getReports);
router.patch('/reports/:id', middleware, checkRole('Admin'), updateReport);

router.get('/audit-logs', middleware, checkRole('Admin'), getAuditLogs);

module.exports = router;
