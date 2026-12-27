const express = require('express');
const router = express.Router();
const { getPublicImpact } = require('../controllers/analyticsControllers');

router.get('/impact', getPublicImpact);

module.exports = router;
