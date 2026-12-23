const jwt = require('jsonwebtoken');

// Runs before any protected route.
// 1. Reads the token from the "Authorization: Bearer <token>" header.
// 2. Verifies the signature and the expiry date.
// 3. Puts the logged in user's id on req.user and continues.
module.exports = function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = header.slice(7); // remove "Bearer "

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id: '...' }
    next();
  } catch (err) {
    // jsonwebtoken tells us why verification failed
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired, please log in again' });
    }
    return res.status(401).json({ message: 'Invalid token' });
  }
};
