// controllers/chatController.js
const Message = require('../models/Message');
const User    = require('../models/User');

// GET /api/chat/contacts
// Returns the list of users this person can chat with:
//   - Recruiters see all job seekers
//   - Job seekers see all recruiters they have exchanged messages with
const getContacts = async (req, res) => {
  try {
    const me = req.user;

    if (me.role === 'recruiter' || me.role === 'admin') {
      // Recruiter: show all job seekers
      const jobSeekers = await User.find({ role: 'jobseeker', isActive: true })
        .select('_id name email profileImage role')
        .sort({ name: 1 });

      // Attach unread count per contact
      const withUnread = await Promise.all(
        jobSeekers.map(async (u) => {
          const unread = await Message.countDocuments({
            sender: u._id, receiver: me._id, read: false,
          });
          return { ...u.toObject(), unread };
        })
      );
      return res.json({ success: true, contacts: withUnread });
    }

    // Job seeker: show recruiters they've chatted with
    const msgs = await Message.find({
      $or: [{ sender: me._id }, { receiver: me._id }],
    }).distinct('sender');

    const senderIds = await Message.find({
      $or: [{ sender: me._id }, { receiver: me._id }],
    }).select('sender receiver');

    const partnerIds = new Set();
    senderIds.forEach((m) => {
      if (m.sender.toString() !== me._id.toString()) partnerIds.add(m.sender.toString());
      if (m.receiver.toString() !== me._id.toString()) partnerIds.add(m.receiver.toString());
    });

    const partners = await User.find({
      _id: { $in: [...partnerIds] },
      role: { $in: ['recruiter', 'admin'] },
    }).select('_id name email profileImage role companyName');

    const withUnread = await Promise.all(
      partners.map(async (u) => {
        const unread = await Message.countDocuments({
          sender: u._id, receiver: me._id, read: false,
        });
        return { ...u.toObject(), unread };
      })
    );

    return res.json({ success: true, contacts: withUnread });
  } catch (err) {
    console.error('getContacts error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/chat/history/:userId
// Returns full message history between the logged-in user and :userId
const getHistory = async (req, res) => {
  try {
    const me     = req.user._id;
    const other  = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: me,    receiver: other },
        { sender: other, receiver: me    },
      ],
    })
      .sort({ createdAt: 1 })
      .populate('sender',   '_id name profileImage')
      .populate('receiver', '_id name profileImage');

    // Mark all incoming messages as read
    await Message.updateMany(
      { sender: other, receiver: me, read: false },
      { read: true }
    );

    res.json({ success: true, messages });
  } catch (err) {
    console.error('getHistory error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/chat/unread-count
// Returns total + per-sender unread counts for the badge and contacts list
const getUnreadCount = async (req, res) => {
  try {
    const breakdown = await Message.aggregate([
      { $match: { receiver: req.user._id, read: false } },
      { $group: { _id: '$sender', count: { $sum: 1 } } },
    ]);

    const perContact = {};
    let total = 0;
    breakdown.forEach(({ _id, count }) => {
      perContact[_id.toString()] = count;
      total += count;
    });

    res.json({ success: true, count: total, perContact });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { getContacts, getHistory, getUnreadCount };
