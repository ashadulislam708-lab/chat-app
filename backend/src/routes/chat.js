const { Router } = require('express');
const auth = require('../middleware/auth');
const { getUsers, getMessages, sendMessage } = require('../controllers/chatController');
const { createGroup, getGroups, getGroupMessages, leaveGroup } = require('../controllers/groupController');

const router = Router();

router.get('/users', auth, getUsers);
router.get('/messages/:userId', auth, getMessages);
router.post('/messages', auth, sendMessage);

// Group routes
router.post('/groups', auth, createGroup);
router.get('/groups', auth, getGroups);
router.get('/groups/:groupId/messages', auth, getGroupMessages);
router.post('/groups/:groupId/leave', auth, leaveGroup);

module.exports = router;
