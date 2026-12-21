const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  instructor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: { type: String, required: true },
});

schema.index({ instructor: 1, date: 1 }, { unique: true });  // allow only one lecture for each instructor and date

module.exports = mongoose.model('Lecture', schema);
