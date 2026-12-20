const Listing = require('../models/Listing');
const asyncHandler = require('../middleware/asyncHandler');
const listingImageController = require('./listingImageController');

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
};

// Loads a listing and makes sure the current user owns it.
async function findOwnedListing(req, res) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    res.status(404);
    throw new Error('Listing not found');
  }
  if (listing.seller.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('You can only change your own listings');
  }
  return listing;
}

// GET /api/listings?q=&category=&condition=&minPrice=&maxPrice=&sort=&page=&limit=
exports.getListings = asyncHandler(async (req, res) => {
  const { q, category, condition, minPrice, maxPrice, sort = 'newest' } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

  const filter = { status: 'available' };
  if (q) filter.$text = { $search: q };
  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .populate('seller', 'name')
      .sort(SORTS[sort] || SORTS.newest)
      .skip((page - 1) * limit)
      .limit(limit),
    Listing.countDocuments(filter),
  ]);

  res.json({ listings, page, pages: Math.ceil(total / limit) || 1, total });
});

// GET /api/listings/mine
exports.getMyListings = asyncHandler(async (req, res) => {
  const listings = await Listing.find({ seller: req.user._id }).sort({ createdAt: -1 });
  res.json({ listings });
});

// GET /api/listings/:id  (seller contact details are only shown to logged-in users)
exports.getListing = asyncHandler(async (req, res) => {
  const fields = req.user ? 'name email phone' : 'name';
  const listing = await Listing.findById(req.params.id).populate('seller', fields);
  if (!listing) {
    res.status(404);
    throw new Error('Listing not found');
  }
  res.json({ listing });
});

// POST /api/listings
exports.createListing = asyncHandler(async (req, res) => {
  const { title, description, specifications, price, category, condition, imageUrl } = req.body;
  await listingImageController.claimForListing(imageUrl, req.user._id, res);
  let listing;
  try {
    listing = await Listing.create({
      title,
      description,
      specifications,
      price,
      category,
      condition,
      imageUrl,
      seller: req.user._id,
    });
  } catch (err) {
    try {
      await listingImageController.scheduleCleanup(imageUrl, req.user._id);
    } catch (cleanupError) {
      err.message += ` Uploaded photo cleanup failed: ${cleanupError.message}`;
    }
    throw err;
  }
  res.status(201).json({ listing });
});

// PUT /api/listings/:id
exports.updateListing = asyncHandler(async (req, res) => {
  const listing = await findOwnedListing(req, res);
  const previousImageUrl = listing.imageUrl;
  const nextImageUrl = req.body.imageUrl === undefined ? previousImageUrl : req.body.imageUrl;
  const imageChanged = nextImageUrl !== previousImageUrl;
  if (imageChanged) {
    await listingImageController.claimForListing(nextImageUrl, req.user._id, res);
  }

  try {
    ['title', 'description', 'specifications', 'price', 'category', 'condition', 'imageUrl', 'status'].forEach((key) => {
      if (req.body[key] !== undefined) listing[key] = req.body[key];
    });
    await listing.save();
  } catch (err) {
    if (imageChanged) {
      try {
        await listingImageController.scheduleCleanup(nextImageUrl, req.user._id);
      } catch (cleanupError) {
        err.message += ` Uploaded photo cleanup failed: ${cleanupError.message}`;
      }
    }
    throw err;
  }

  if (imageChanged) {
    await listingImageController.scheduleCleanup(previousImageUrl, req.user._id);
  }
  res.json({ listing });
});

// DELETE /api/listings/:id
exports.deleteListing = asyncHandler(async (req, res) => {
  const listing = await findOwnedListing(req, res);
  const { imageUrl } = listing;
  await listing.deleteOne();
  await listingImageController.scheduleCleanup(imageUrl, req.user._id);
  res.json({ message: 'Listing deleted' });
});
