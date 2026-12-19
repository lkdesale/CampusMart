const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('./asyncHandler');

async function userFromHeader(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  return User.findById(decoded.id);
}

// Requires a valid token.
const protect = asyncHandler(async (req, res, next) => {
  let user = null;
  try {
    user = await userFromHeader(req);
  } catch (err) {
    user = null;
  }
  if (!user) {
    res.status(401);
    throw new Error('Not authorized. Please log in.');
  }
  req.user = user;
  next();
});

// Attaches req.user if a valid token is sent, otherwise continues anonymously.
const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    req.user = await userFromHeader(req);
  } catch (err) {
    req.user = null;
  }
  next();
});

module.exports = { protect, optionalAuth };
