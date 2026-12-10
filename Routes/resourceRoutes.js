const express = require('express');
const router = express.Router();
const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const { Resource, addResource, donorResource, getResource, updateResource, deleteResource } = require('../controllers/resourceControllers');

router.get('/resources/donor/:donorId', middleware, checkRole('Donor', 'Admin'), donorResource);
router.get('/resources', middleware, Resource);
router.post('/resources', middleware, checkRole('Donor'), addResource);
router.get('/resources/:id', middleware, getResource);
router.patch('/resources/:id', middleware, checkRole('Donor'), updateResource);
router.delete('/resources/:id', middleware, checkRole('Donor', 'Admin'), deleteResource);

module.exports = router;
