const express = require('express');
const router = express.Router();
const User = require('../models/User');

// list other users
router.get('/', async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user.id } }).select('_id username avatar createdAt');
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
