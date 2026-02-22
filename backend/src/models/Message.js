const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    default: null,
  },
  content: {
    type: String,
    required: true,
    maxlength: 1000,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  isRead: {
    type: Boolean,
    default: false,
  },
});

// Exactly one of receiverId or groupId must be set
messageSchema.pre('validate', function () {
  const hasReceiver = this.receiverId != null;
  const hasGroup = this.groupId != null;
  if (hasReceiver === hasGroup) {
    this.invalidate('receiverId', 'Message must have either receiverId or groupId, but not both');
  }
});

messageSchema.index({ senderId: 1, receiverId: 1, timestamp: -1 });
messageSchema.index({ groupId: 1, timestamp: -1 });

module.exports = mongoose.model('Message', messageSchema);
