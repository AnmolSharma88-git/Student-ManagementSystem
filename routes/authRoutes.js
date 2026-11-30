
const express = require('express');
const router = express.Router();

const {
    loginUser,
    registerStudent,
    changeOwnPassword,
    logoutUser,
    getCurrentUser
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/login', loginUser);
router.post('/register', registerStudent);
router.post('/logout', logoutUser);
router.post('/change-password', authMiddleware, changeOwnPassword);
router.get('/me', authMiddleware, getCurrentUser);

module.exports = router;
