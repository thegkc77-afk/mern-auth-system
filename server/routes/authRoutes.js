const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

const SALT_ROUNDS = 10;
const MIN_PASSWORD_BYTES = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt silently cuts anything longer, so we reject it
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Small helper: builds the JWT for a user id.
function createToken(userId) {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' } // bonus: the token expires
  );
}

// POST /api/auth/register -> create a new user
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }

    const passwordBytes = Buffer.byteLength(password, 'utf8');
    if (passwordBytes < MIN_PASSWORD_BYTES || passwordBytes > MAX_PASSWORD_BYTES) {
      return res.status(400).json({
        message: `Password must be between ${MIN_PASSWORD_BYTES} and ${MAX_PASSWORD_BYTES} bytes`,
      });
    }

    // The name is optional in the API: when it is missing we use the part of the email
    // before the @, so an older client that does not send it still works.
    const cleanName =
      typeof name === 'string' && name.trim() ? name.trim() : cleanEmail.split('@')[0];

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    // Hash the password before saving it.
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
    });

    res.status(201).json({
      message: 'User registered successfully',
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    // Two signups with the same email at the same moment: the unique index fires here.
    if (err.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    console.error(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// POST /api/auth/login -> check email + password, return a JWT
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // bcrypt compares the plain password with the stored hash.
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = createToken(user._id);

    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

// POST /api/auth/logout -> the client throws its token away
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

// GET /api/auth/me -> the logged in user, checked by the JWT middleware.
// The dashboard calls this route; it is the same protected data as GET /api/users/me,
// returned in the small shape the dashboard screen displays.
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ message: 'This account no longer exists' });
    }
    res.json({
      user: { id: String(user._id), email: user.email, createdAt: user.createdAt },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong' });
  }
});

module.exports = router;
