const { Router } = require('express');
const auth = require('../middleware/auth');
const { getUsers, getMessages, sendMessage } = require('../controllers/chatController');

const router = Router();

router.get('/users', auth, getUsers);
router.get('/messages/:userId', auth, getMessages);
router.post('/messages', auth, sendMessage);

module.exports = router;
