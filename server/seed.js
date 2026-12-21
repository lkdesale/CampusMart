// Seeds CampusMart with six demo sellers and sample listings.
// Run from the server folder: npm run seed

require('dotenv').config();

const mongoose = require('mongoose');
const User = require('./models/User');
const Listing = require('./models/Listing');

const demoPassword = 'demo123';

const demoSellers = [
  {
    name: 'Aarav Sharma',
    email: 'aarav@campusmart.dev',
    phone: '9876543210',
  },
  {
    name: 'Priya Patel',
    email: 'priya@campusmart.dev',
    phone: '9876543211',
  },
  {
    name: 'Rohan Mehta',
    email: 'rohan@campusmart.dev',
    phone: '9876543212',
  },
  {
    name: 'Ananya Desai',
    email: 'ananya@campusmart.dev',
    phone: '9876543213',
  },
  {
    name: 'Ishaan Verma',
    email: 'ishaan@campusmart.dev',
    phone: '9876543214',
  },
  {
    name: 'Sneha Kulkarni',
    email: 'sneha@campusmart.dev',
    phone: '9876543215',
  },
];

const samples = [
  {
    sellerEmail: 'aarav@campusmart.dev',
    title: 'Engineering Mathematics',
    description: 'Tenth edition, light highlighting in first three chapters.',
    price: 350,
    category: 'books',
    condition: 'good',
    imageUrl: '/assets/products/kreyszig-engineering-mathematics.jpg',
  },
  {
    sellerEmail: 'priya@campusmart.dev',
    title: 'Hero Sprint 26" cycle',
    description: 'Used for one year around campus. New tyres, recently serviced.',
    price: 3200,
    category: 'cycles',
    condition: 'good',
    imageUrl: '/assets/products/hero-sprint-26-cycle.jpg',
  },
  {
    sellerEmail: 'rohan@campusmart.dev',
    title: 'Study table with drawer',
    description: 'Solid wood, fits a hostel room. Pickup only.',
    price: 1800,
    category: 'furniture',
    condition: 'fair',
    imageUrl: '/assets/products/study-table-with-drawer.jpg',
  },
  {
    sellerEmail: 'ananya@campusmart.dev',
    title: 'Scientific calculator fx-991EX',
    description: 'Works perfectly, comes with cover.',
    price: 700,
    category: 'electronics',
    condition: 'like-new',
    imageUrl: '/assets/products/scientific-calculator-fx-991ex.jpg',
  },
  {
    sellerEmail: 'ishaan@campusmart.dev',
    title: 'Lab coat (size M)',
    description: 'Washed, worn for one semester.',
    price: 150,
    category: 'clothing',
    condition: 'good',
    imageUrl: '/assets/products/lab-coat-size-m.jpg',
  },
  {
    sellerEmail: 'sneha@campusmart.dev',
    title: 'Drawing board and T-square',
    description: 'Engineering graphics set, barely used.',
    price: 400,
    category: 'stationery',
    condition: 'like-new',
    imageUrl: '/assets/products/drawing-board-t-square.jpg',
  },
];

async function seedDatabase() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing from your server .env file.');
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB.');
    
    await Listing.deleteOne({ title: 'College Bag' });
    console.log('Removed old College Bag listing.');

    // Create or update the six demo seller accounts.
    const sellers = {};

    for (const sellerData of demoSellers) {
      const seller = await User.findOneAndUpdate(
        { email: sellerData.email },
        {
          $set: {
            name: sellerData.name,
            phone: sellerData.phone,
          },
          $setOnInsert: {
            password: demoPassword,
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      sellers[sellerData.email] = seller;
      console.log(`Seller ready: ${seller.name}`);
    }

    // Create or update each sample listing and assign its own seller.
    for (const sample of samples) {
      const seller = sellers[sample.sellerEmail];

      await Listing.findOneAndUpdate(
        { title: sample.title },
        {
          $set: {
            title: sample.title,
            description: sample.description,
            price: sample.price,
            category: sample.category,
            condition: sample.condition,
            imageUrl: sample.imageUrl,
            seller: seller._id,
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      console.log(`Listing ready: ${sample.title} — ${seller.name}`);
    }

    console.log('\nCampusMart demo data seeded successfully!');
    console.log('Demo password for the six seller accounts:', demoPassword);
  } catch (error) {
    console.error('\nSeeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB connection closed.');
  }
}

seedDatabase();