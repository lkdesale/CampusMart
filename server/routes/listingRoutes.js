const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/listingController');
const { protect, optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CATEGORIES, CONDITIONS } = require('../models/Listing');

const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 100 }).withMessage('Title is too long'),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 1000 }).withMessage('Description is too long'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be 0 or more'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('condition').optional().isIn(CONDITIONS).withMessage('Invalid condition'),
  body('imageUrl').optional({ checkFalsy: true }).isURL().withMessage('Image must be a valid URL'),
];

const updateRules = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be 0 or more'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('condition').optional().isIn(CONDITIONS).withMessage('Invalid condition'),
  body('status').optional().isIn(['available', 'sold']).withMessage('Invalid status'),
  body('imageUrl').optional({ checkFalsy: true }).isURL().withMessage('Image must be a valid URL'),
];

router.get('/', c.getListings);
router.get('/mine', protect, c.getMyListings); // must come before '/:id'
router.get('/:id', optionalAuth, c.getListing);
router.post('/', protect, createRules, validate, c.createListing);
router.put('/:id', protect, updateRules, validate, c.updateListing);
router.delete('/:id', protect, c.deleteListing);

module.exports = router;
