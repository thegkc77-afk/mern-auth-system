const mongoose = require('mongoose');

// One user = one document in the "users" collection.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true, // no two users with the same email
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, // basic email shape check
    },
    password: {
      type: String,
      required: true,
      select: false, // the hash is never sent back unless a query asks for it
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

module.exports = mongoose.model('User', userSchema);
