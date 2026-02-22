const Message = require('../models/Message');
const Group = require('../models/Group');

// userId (string) -> socketId (string)
const onlineUsers = new Map();

function registerHandlers(io, socket) {
  const userId = socket.userId;

  socket.on('join', async (joinUserId) => {
    onlineUsers.set(userId, socket.id);

    // Join Socket.IO rooms for all groups this user belongs to
    try {
      const groups = await Group.find({ members: userId }).select('_id').lean();
      for (const group of groups) {
        socket.join(`group_${group._id}`);
      }
    } catch (err) {
      console.error('Error joining group rooms:', err.message);
    }

    // Notify all other users that this user is online
    socket.broadcast.emit('user_online', userId);

    // Send the list of currently online users to the newly connected user
    for (const [onlineUserId] of onlineUsers) {
      if (onlineUserId !== userId) {
        socket.emit('user_online', onlineUserId);
      }
    }
  });

  socket.on('send_message', async ({ receiverId, groupId, content, tempId }) => {
    try {
      if (groupId) {
        // Group message
        const message = await Message.create({
          senderId: userId,
          groupId,
          content,
        });

        const msgObj = message.toObject();

        // Emit to group room (excludes sender)
        socket.to(`group_${groupId}`).emit('receive_group_message', msgObj);

        // Confirm to sender
        socket.emit('message_sent', { ...msgObj, tempId });
      } else {
        // Direct message (existing behavior)
        const message = await Message.create({
          senderId: userId,
          receiverId,
          content,
        });

        const msgObj = message.toObject();

        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('receive_message', msgObj);
        }

        socket.emit('message_sent', { ...msgObj, tempId });
      }
    } catch (err) {
      console.error('Error sending message:', err.message);
    }
  });

  // DM typing
  socket.on('typing', ({ receiverId, isTyping }) => {
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('typing_indicator', { userId, isTyping });
    }
  });

  // Group typing
  socket.on('group_typing', ({ groupId, isTyping }) => {
    socket.to(`group_${groupId}`).emit('group_typing_indicator', {
      userId,
      groupId,
      isTyping,
    });
  });

  // Group created — join members to room and notify them
  socket.on('group_created', ({ group }) => {
    socket.join(`group_${group._id}`);

    for (const member of group.members) {
      const memberId = typeof member === 'object' ? String(member._id || member) : String(member);
      if (memberId === userId) continue;

      const memberSocketId = onlineUsers.get(memberId);
      if (memberSocketId) {
        const memberSocket = io.sockets.sockets.get(memberSocketId);
        if (memberSocket) {
          memberSocket.join(`group_${group._id}`);
        }
        io.to(memberSocketId).emit('group_added', group);
      }
    }
  });

  // Leave group
  socket.on('leave_group', ({ groupId }) => {
    socket.leave(`group_${groupId}`);
    socket.to(`group_${groupId}`).emit('group_member_left', {
      groupId,
      userId,
    });
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(userId);
    socket.broadcast.emit('user_offline', userId);
  });
}

module.exports = { registerHandlers, onlineUsers };
