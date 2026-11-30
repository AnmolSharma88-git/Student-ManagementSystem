const jwt = require('jsonwebtoken');
const Student = require('../model/student');
const Faculty = require('../model/faculty');
const { AUTH_COOKIE_NAME } = require('../config/authCookie');

const authMiddleware = async (req, res, next) => {
    const token = req.cookies && req.cookies[AUTH_COOKIE_NAME];
    if (!token) {
        return res.status(401).json({
            message: 'Token required'
        });
    }

    let userData;
    try {
        userData = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }

    const UserModel = userData.role === 'student'
        ? Student
        : ['faculty', 'admin'].includes(userData.role)
            ? Faculty
            : null;
    if (!UserModel || !userData.id || !userData.iat) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }

    try {
        const user = await UserModel.findById(userData.id).select('+passwordChangedAt');
        if (!user) {
            return res.status(401).json({
                message: 'Invalid or expired token'
            });
        }

        if (user.role !== userData.role) {
            return res.status(401).json({
                message: 'Invalid or expired token'
            });
        }

        const passwordChangedAtSecond = user.passwordChangedAt
            ? Math.floor(user.passwordChangedAt.getTime() / 1000)
            : null;
        if (passwordChangedAtSecond !== null && userData.iat < passwordChangedAtSecond) {
            return res.status(401).json({
                message: 'Invalid or expired token'
            });
        }

        req.user = {
            id: userData.id,
            role: userData.role
        };
        return next();
    } catch (error) {
        return res.status(503).json({
            message: 'Authentication is temporarily unavailable'
        });
    }
};

module.exports = authMiddleware;
