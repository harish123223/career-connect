// socket.js
// Socket.io real-time chat handler
const jwt     = require('jsonwebtoken');
const User    = require('./models/User');
const Message = require('./models/Message');

// Map of userId -> socketId for online tracking
const onlineUsers = new Map();

const initSocket = (io) => {

  // ── Auth middleware for every socket connection ──────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication error: no token'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user    = await User.findById(decoded.id).select('-password');
      if (!user || !user.isActive) return next(new Error('Authentication error: invalid user'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error: ' + err.message));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    onlineUsers.set(userId, socket.id);

    // Join a personal room so messages can be targeted
    socket.join(userId);

    // Broadcast updated online list to all clients
    io.emit('online_users', [...onlineUsers.keys()]);

    console.log(`💬 Socket connected: ${socket.user.name} (${userId})`);

    // ── Send a message ───────────────────────────────────────────────────
    socket.on('send_message', async ({ receiverId, content }) => {
      try {
        if (!receiverId || !content?.trim()) return;

        const message = await Message.create({
          sender:   socket.user._id,
          receiver: receiverId,
          content:  content.trim(),
        });

        const populated = await Message.findById(message._id)
          .populate('sender',   '_id name profileImage')
          .populate('receiver', '_id name profileImage');

        // Send to receiver's room
        io.to(receiverId).emit('receive_message', populated);
        // Echo back to sender (confirms delivery)
        socket.emit('receive_message', populated);
      } catch (err) {
        console.error('send_message error:', err);
        socket.emit('chat_error', { message: 'Failed to send message' });
      }
    });

    // ── Typing indicators ────────────────────────────────────────────────
    socket.on('typing_start', ({ receiverId }) => {
      io.to(receiverId).emit('typing_start', { senderId: userId });
    });

    socket.on('typing_stop', ({ receiverId }) => {
      io.to(receiverId).emit('typing_stop', { senderId: userId });
    });

    // ── Mark messages as read ────────────────────────────────────────────
    socket.on('mark_read', async ({ senderId }) => {
      try {
        await Message.updateMany(
          { sender: senderId, receiver: socket.user._id, read: false },
          { read: true }
        );
        // Notify sender their messages were read
        io.to(senderId).emit('messages_read', { by: userId });
      } catch (err) {
        console.error('mark_read error:', err);
      }
    });

    // ── Disconnect ───────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      io.emit('online_users', [...onlineUsers.keys()]);
      console.log(`💬 Socket disconnected: ${socket.user.name}`);
    });
  });
};

module.exports = { initSocket };
