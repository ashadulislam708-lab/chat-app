const Message = require('../models/Message');

// userId (string) -> socketId (string)
const onlineUsers = new Map();

function registerHandlers(io, socket) {
  const userId = socket.userId;

  socket.on('join', (joinUserId) => {
    onlineUsers.set(userId, socket.id);

    // Notify all other users that this user is online
    socket.broadcast.emit('user_online', userId);

    // Send the list of currently online users to the newly connected user
    for (const [onlineUserId] of onlineUsers) {
      if (onlineUserId !== userId) {
        socket.emit('user_online', onlineUserId);
      }
    }
  });

  socket.on('send_message', async ({ receiverId, content, tempId }) => {
    try {
      const message = await Message.create({
        senderId: userId,
        receiverId,
        content,
      });

      const msgObj = message.toObject();

      // Send to receiver if online
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('receive_message', msgObj);
      }

      // Confirm to sender with tempId for optimistic update replacement
      socket.emit('message_sent', { ...msgObj, tempId });
    } catch (err) {
      console.error('Error sending message:', err.message);
    }
  });

  socket.on('typing', ({ receiverId, isTyping }) => {
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('typing_indicator', { userId, isTyping });
    }
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(userId);
    socket.broadcast.emit('user_offline', userId);
  });
}

module.exports = { registerHandlers, onlineUsers };
