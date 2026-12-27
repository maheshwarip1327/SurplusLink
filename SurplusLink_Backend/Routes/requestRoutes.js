const express = require('express');
const router = express.Router();

const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const {
    createRequest,
    matchDonors,
    Request,
    receiverRequest,
    updateRequest,
    cancelRequest,
    deleteRequest,
    singleRequest,
    Volunteer,
    getRequestTracking
} = require('../controllers/requestControllers');

// Automatic Donor Matching
router.post('/match', middleware, checkRole('Receiver', 'Admin'), matchDonors);

// Getting Donor Requests
router.get('/donor/:donorId', middleware, checkRole('Donor', 'Admin'), Request);

// Getting Receiver Requests
router.get('/receiver/:receiverId', middleware, checkRole('Receiver', 'Admin'), receiverRequest);

// Getting Volunteer Requests
router.get('/volunteer/:volunteerId', middleware, checkRole('Volunteer', 'Admin'), Volunteer);

// Creating New Request
router.post('/', middleware, checkRole('Receiver'), createRequest);

// Cancelling Request (Receiver; restores reserved stock if Accepted / Volunteer Assigned)
router.patch('/:id/cancel', middleware, checkRole('Receiver'), cancelRequest);

// Updating Request Status (Donor: Accepted / Rejected)
router.patch('/:id/:status', middleware, checkRole('Donor'), updateRequest);

// Deleting Pending Request
router.delete('/:id', middleware, checkRole('Receiver'), deleteRequest);

// Live GPS Tracking Snapshot
router.get('/:id/tracking', middleware, getRequestTracking);

// Getting Single Request
router.get('/:id', middleware, singleRequest);

module.exports = router;
