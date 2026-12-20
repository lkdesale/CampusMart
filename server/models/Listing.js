const mongoose = require('mongoose');

const CATEGORIES = ['books', 'electronics', 'furniture', 'cycles', 'clothing', 'stationery', 'other'];
const CONDITIONS = ['new', 'like-new', 'good', 'fair'];

const listingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    specifications: { type: String, trim: true, maxlength: 2000, default: '' },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    condition: { type: String, enum: CONDITIONS, default: 'good' },
    imageUrl: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['available', 'sold'], default: 'available' },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

listingSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Listing', listingSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.CONDITIONS = CONDITIONS;
