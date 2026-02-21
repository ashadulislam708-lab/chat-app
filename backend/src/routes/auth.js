const { Router } = require('express');
const auth = require('../middleware/auth');
const { signup, login, me, logout } = require('../controllers/authController');

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', auth, me);
router.post('/logout', auth, logout);

module.exports = router;
