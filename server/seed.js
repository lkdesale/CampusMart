// Fills the database with a demo account and sample listings: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Listing = require('./models/Listing');

const samples = [
  ['Engineering Mathematics (Kreyszig)', 'Tenth edition, light highlighting in first three chapters.', 350, 'books', 'good'],
  ['Hero Sprint 26" cycle', 'Used for one year around campus. New tyres, recently serviced.', 3200, 'cycles', 'good'],
  ['Study table with drawer', 'Solid wood, fits a hostel room. Pickup only.', 1800, 'furniture', 'fair'],
  ['Scientific calculator fx-991EX', 'Works perfectly, comes with cover.', 700, 'electronics', 'like-new'],
  ['Lab coat (size M)', 'Washed, worn for one semester.', 150, 'clothing', 'good'],
  ['Drawing board and T-square', 'Engineering graphics set, barely used.', 400, 'stationery', 'like-new'],
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({ email: 'demo@campusmart.dev' }), Listing.deleteMany({})]);
  const seller = await User.create({
    name: 'Demo Student',
    email: 'demo@campusmart.dev',
    password: 'demo123',
    phone: '9999999999',
  });
  await Listing.insertMany(
    samples.map(([title, description, price, category, condition]) => ({
      title, description, price, category, condition, seller: seller._id,
    }))
  );
  console.log('Seeded. Log in with demo@campusmart.dev / demo123');
  await mongoose.disconnect();
})();
