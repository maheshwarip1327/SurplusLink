const express = require('express');
const router = express.Router();
const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const { createRequest, Request, receiverRequest, updateRequest, deleteRequest, singleRequest, Volunteer } = require('../controllers/requestControllers');

router.get('/requests/donor/:donorId', middleware, checkRole('Donor', 'Admin'), Request);
router.get('/requests/receiver/:receiverId', middleware, checkRole('Receiver', 'Admin'), receiverRequest);
router.get('/requests/volunteer/:volunteerId', middleware, checkRole('Volunteer', 'Admin'), Volunteer);
router.post('/requests', middleware, checkRole('Receiver'), createRequest);
router.patch('/requests/:id/:status', middleware, checkRole('Donor'), updateRequest);
router.delete('/requests/:id', middleware, checkRole('Receiver'), deleteRequest);
router.get('/requests/:id', middleware, singleRequest);

module.exports = router;
