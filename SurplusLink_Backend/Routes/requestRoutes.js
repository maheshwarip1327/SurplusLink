const express = require('express');
const router = express.Router();

const { middleware, checkRole } = require('../middlewares/AuthMiddleware');

const { createRequest, Request, receiverRequest, updateRequest, deleteRequest, singleRequest, Volunteer } = require('../controllers/requestControllers');

//Getting Donor Requests
router.get('/donor/:donorId', middleware, checkRole('Donor', 'Admin'), Request);

//Getting Receiver Requests
router.get('/receiver/:receiverId', middleware, checkRole('Receiver', 'Admin'), receiverRequest);

//Getting Volunteer Requests
router.get('/volunteer/:volunteerId', middleware, checkRole('Volunteer', 'Admin'), Volunteer);

//Creating New Request
router.post('/', middleware, checkRole('Receiver'), createRequest);

//Updating Request Status
router.patch('/:id/:status', middleware, checkRole('Donor'), updateRequest);

//Deleting Request
router.delete('/:id', middleware, checkRole('Receiver'), deleteRequest);

//Getting Single Request
router.get('/:id', middleware, singleRequest);

module.exports = router;
