const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  archived: { type: Boolean, default: false },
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

schema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } },
);

module.exports = mongoose.model('Course', schema);
