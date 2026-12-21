const express = require('express');
const router = express.Router();

router.use('/home', require('./home'));
router.use(require('./schedule'));

module.exports = router;
