const User = require('../models/User');
const Message = require('../models/Message');

exports.getUsers = async (req, res, next) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select('-password -__v');
    res.json(users);
  } catch (err) {
    next(err);
  }
};

exports.getMessages = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({
      $or: [
        { senderId: req.user._id, receiverId: userId },
        { senderId: userId, receiverId: req.user._id },
      ],
    })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Reverse to return in chronological order (oldest first)
    messages.reverse();

    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { receiverId, content } = req.body;

    if (!receiverId || !content) {
      return res.status(400).json({ message: 'receiverId and content are required' });
    }

    if (content.length > 1000) {
      return res.status(400).json({ message: 'Message cannot exceed 1000 characters' });
    }

    const message = await Message.create({
      senderId: req.user._id,
      receiverId,
      content,
    });

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
};
