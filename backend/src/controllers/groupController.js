const Group = require('../models/Group');
const Message = require('../models/Message');

exports.createGroup = async (req, res, next) => {
  try {
    const { name, members } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Group name is required' });
    }
    if (!Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ message: 'At least one member is required' });
    }

    // Ensure creator is included, deduplicate
    const memberSet = new Set(members.map(String));
    memberSet.add(String(req.user._id));

    const group = await Group.create({
      name: name.trim(),
      members: [...memberSet],
      createdBy: req.user._id,
    });

    await group.populate('members', 'name email');

    res.status(201).json(group);
  } catch (err) {
    next(err);
  }
};

exports.getGroups = async (req, res, next) => {
  try {
    const groups = await Group.find({ members: req.user._id })
      .populate('members', 'name email')
      .sort({ updatedAt: -1 })
      .lean();

    res.json(groups);
  } catch (err) {
    next(err);
  }
};

exports.getGroupMessages = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    if (!group.members.map(String).includes(String(req.user._id))) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }

    const messages = await Message.find({ groupId })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    messages.reverse();

    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

exports.leaveGroup = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }
    if (!group.members.map(String).includes(String(req.user._id))) {
      return res.status(400).json({ message: 'You are not a member of this group' });
    }

    group.members = group.members.filter(
      (m) => String(m) !== String(req.user._id)
    );

    if (group.members.length === 0) {
      await Group.findByIdAndDelete(groupId);
    } else {
      await group.save();
    }

    res.json({ message: 'Left the group' });
  } catch (err) {
    next(err);
  }
};
