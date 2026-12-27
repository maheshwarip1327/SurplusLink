const express = require('express');
const router = express.Router();

const { middleware } = require('../middlewares/AuthMiddleware');
const {
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead
} = require('../controllers/notificationControllers');

router.get('/', middleware, getMyNotifications);
router.patch('/read-all', middleware, markAllNotificationsRead);
router.patch('/:id/read', middleware, markNotificationRead);

module.exports = router;
