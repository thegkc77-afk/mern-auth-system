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
    },
    password: {
      type: String,
      required: true, // this always stores the bcrypt hash, never the plain password
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

module.exports = mongoose.model('User', userSchema);
