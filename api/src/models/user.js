const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  inactive: { type: Boolean, default: false },
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'instructor'], required: true },
});

module.exports = mongoose.model('User', schema);
