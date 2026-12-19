const { validationResult } = require('express-validator');

module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  res.status(400);
  const message = result
    .array()
    .map((e) => e.msg)
    .join('. ');
  next(new Error(message));
};
