const express = require('express');
const router = express.Router();
const controller = require('../controllers/listingImageController');
const { protect } = require('../middleware/auth');

router.post(
  '/',
  protect,
  express.raw({ type: 'image/*', limit: '5mb' }),
  controller.upload
);
router.get('/:id', controller.getImage);
router.delete('/:id', protect, controller.remove);

module.exports = router;
