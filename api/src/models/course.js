const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  level: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  image: {
    type: String,
    required: true,
    trim: true,
    match: /^https?:\/\/\S+$/i,
  },
});

module.exports = mongoose.model('Course', schema);
