const User = require('../models/User');
const Listing = require('../models/Listing');
const asyncHandler = require('../middleware/asyncHandler');

// GET /api/wishlist
exports.getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'wishlist',
    populate: { path: 'seller', select: 'name' },
  });
  res.json({ listings: user.wishlist.filter(Boolean) });
});

// POST /api/wishlist/:id
exports.addToWishlist = asyncHandler(async (req, res) => {
  if (!(await Listing.exists({ _id: req.params.id }))) {
    res.status(404);
    throw new Error('Listing not found');
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $addToSet: { wishlist: req.params.id } },
    { new: true }
  );
  res.json({ wishlist: user.wishlist });
});

// DELETE /api/wishlist/:id
exports.removeFromWishlist = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { wishlist: req.params.id } },
    { new: true }
  );
  res.json({ wishlist: user.wishlist });
});
