const express = require('express');
const router = express.Router();

const { middleware, checkRole } = require('../middlewares/AuthMiddleware');
const { uploadImage } = require('../middlewares/upload');
const {
    Resource,
    addResource,
    donorResource,
    getResource,
    updateResource,
    uploadResourceImage,
    deactivateResource,
    deleteResource
} = require('../controllers/resourceControllers');
const { matchDonors } = require('../controllers/requestControllers');

// Getting Donor's Resources
router.get('/donor/:donorId', middleware, checkRole('Donor', 'Admin'), donorResource);

// Matching Eligible Donors / Resources
router.get('/match', middleware, checkRole('Receiver', 'Admin'), matchDonors);

// Getting All Resources (search, filter, distance, sort, pagination)
router.get('/', middleware, Resource);

// Adding New Resource
router.post('/', middleware, checkRole('Donor'), addResource);

// Getting Single Resource
router.get('/:id', middleware, getResource);

// Updating Resource
router.patch('/:id', middleware, checkRole('Donor'), updateResource);

// Uploading Resource Image
router.patch('/:id/image', middleware, checkRole('Donor'), uploadImage.single('image'), uploadResourceImage);

// Deactivating Resource (cancels pending requests safely)
router.patch('/:id/deactivate', middleware, checkRole('Donor', 'Admin'), deactivateResource);

// Deleting Resource
router.delete('/:id', middleware, checkRole('Donor', 'Admin'), deleteResource);

module.exports = router;
