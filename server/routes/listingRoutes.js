const router = require('express').Router();
const { body } = require('express-validator');
const c = require('../controllers/listingController');
const { protect, optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CATEGORIES, CONDITIONS } = require('../models/Listing');

const demoImagePaths = new Set([
  '/assets/products/kreyszig-engineering-mathematics.jpg',
  '/assets/products/hero-sprint-26-cycle.jpg',
  '/assets/products/study-table-with-drawer.jpg',
  '/assets/products/scientific-calculator-fx-991ex.jpg',
  '/assets/products/lab-coat-size-m.jpg',
  '/assets/products/drawing-board-t-square.jpg',
]);

const isAllowedImageUrl = (value) => {
  if (typeof value !== 'string') return false;
  if (/^\/api\/listing-images\/[a-f\d]{24}$/i.test(value)) return true;
  if (demoImagePaths.has(value)) return true;

  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
};

const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 100 }).withMessage('Title is too long'),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 1000 }).withMessage('Description is too long'),
  body('specifications').optional().isString().withMessage('Specifications must be text').bail().trim().isLength({ max: 2000 }).withMessage('Specifications are too long'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be 0 or more'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('condition').optional().isIn(CONDITIONS).withMessage('Invalid condition'),
  body('imageUrl').optional({ checkFalsy: true }).custom(isAllowedImageUrl).withMessage('Image must be a valid HTTP(S) URL, uploaded photo, or demo asset'),
];

const updateRules = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('specifications').optional().isString().withMessage('Specifications must be text').bail().trim().isLength({ max: 2000 }).withMessage('Specifications are too long'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be 0 or more'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('condition').optional().isIn(CONDITIONS).withMessage('Invalid condition'),
  body('status').optional().isIn(['available', 'sold']).withMessage('Invalid status'),
  body('imageUrl').optional({ checkFalsy: true }).custom(isAllowedImageUrl).withMessage('Image must be a valid HTTP(S) URL, uploaded photo, or demo asset'),
];

router.get('/', c.getListings);
router.get('/mine', protect, c.getMyListings); // must come before '/:id'
router.get('/:id', optionalAuth, c.getListing);
router.post('/', protect, createRules, validate, c.createListing);
router.put('/:id', protect, updateRules, validate, c.updateListing);
router.delete('/:id', protect, c.deleteListing);

module.exports = router;
