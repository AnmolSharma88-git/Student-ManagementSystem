
const express = require('express');
const router = express.Router();

const {loginUser,getCurrentUser} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/login', loginUser);
router.get('/me', authMiddleware, getCurrentUser);

module.exports = router;
