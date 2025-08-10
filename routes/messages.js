const express = require('express');
const router = express.Router();
const Message = require('../models/Message');

// get messages between current user and :userId
router.get('/:userId', async (req, res) => {
  const userId = req.params.userId;
  const me = req.user.id;
  try {
    const msgs = await Message.find({
      $or: [
        { from: me, to: userId },
        { from: userId, to: me }
      ]
    }).sort({ createdAt: 1 });
    res.json(msgs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
