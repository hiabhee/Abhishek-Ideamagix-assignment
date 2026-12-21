const mongoose = require('mongoose');

function connect() {
  return mongoose.connect(process.env.DB_URL, {
    serverSelectionTimeoutMS: 5000,
  });
}

module.exports = connect;
