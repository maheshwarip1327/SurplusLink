const express = require('express');
const router = express.Router();
const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const { createReport } = require('../controllers/reportControllers');

router.post('/reports', middleware, checkRole('Receiver'), createReport);

module.exports = router;
