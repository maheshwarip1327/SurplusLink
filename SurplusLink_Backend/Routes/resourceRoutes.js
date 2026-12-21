const express = require('express');
const router = express.Router();

const { middleware, checkRole } = require('../middlewares/AuthMiddleware');

const { Resource, addResource, donorResource, getResource, updateResource, deleteResource } = require('../controllers/resourceControllers');

//Getting Donor's Resources
router.get('/donor/:donorId', middleware, checkRole('Donor', 'Admin'), donorResource);

//Getting All Resources
router.get('/', middleware, Resource);

//Adding New Resource
router.post('/', middleware, checkRole('Donor'), addResource);

//Getting Single Resource
router.get('/:id', middleware, getResource);

//Updating Resource
router.patch('/:id', middleware, checkRole('Donor'), updateResource);

//Deleting Resource
router.delete('/:id', middleware, checkRole('Donor', 'Admin'), deleteResource);

module.exports = router;
