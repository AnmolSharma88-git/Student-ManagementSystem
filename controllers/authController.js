const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const Student = require('../model/student');
const Faculty = require('../model/faculty');
const {
    AUTH_COOKIE_NAME,
    AUTH_COOKIE_OPTIONS,
    AUTH_COOKIE_CLEAR_OPTIONS,
    JWT_EXPIRES_IN
} = require('../config/authCookie');

function getUserModel(role) {
    if (role === 'student') return Student;
    if (role === 'faculty' || role === 'admin') return Faculty;
    return null;
}

function withoutSensitiveFields(user) {
    const userData = user.toObject();
    delete userData.password;
    delete userData.passwordChangedAt;
    return userData;
}

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const role = typeof req.body.role === 'string' ? req.body.role.trim().toLowerCase() : '';
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password ||
            !role
        ) {
            return res.status(400).json({
                message: 'Email, password and role are required'
            });
        }

        const UserModel = getUserModel(role);
        if (!UserModel) {
            return res.status(400).json({
                message: 'Check the account role and try again'
            });
        }

        const query = { email: email.toLowerCase().trim() };
        if (role !== 'student') query.role = role;
        const user = await UserModel.findOne(query).select('+password');
        if (!user) {
            return res.status(401).json({
                message: 'Invalid email, password or role'
            });
        }

        const passwordIsHashed = /^\$2[aby]\$\d{2}\$/.test(user.password);
        const correctPassword = passwordIsHashed
            ? await bcrypt.compare(password, user.password)
            : password === user.password;
        if (!correctPassword) {
            return res.status(401).json({
                message: 'Invalid email, password or role'
            });
        }

        if (!passwordIsHashed) {
            user.password = password;
            await user.save();
        }

        const token = jwt.sign({
            id: user._id,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

        res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);

        return res.status(200).json({
            message: 'Login successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Login could not be completed'
        });
    }
};

const registerStudent = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            dob,
            gender,
            address,
            department,
            semester,
            admissionDate
        } = req.body;

        const student = await Student.create({
            name,
            email,
            password,
            phone,
            dob,
            gender,
            address,
            department,
            semester,
            admissionDate,
            role: 'student'
        });

        return res.status(201).json({
            message: 'Student account created successfully',
            student: withoutSensitiveFields(student)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'An account with one of those details already exists'
            });
        }
        return res.status(400).json({
            message: error.message || 'Student registration could not be completed'
        });
    }
};

const changeOwnPassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
            return res.status(400).json({
                message: 'Current password and new password are required'
            });
        }
        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: 'Choose a new password different from your current password'
            });
        }

        const UserModel = getUserModel(req.user.role);
        if (!UserModel) {
            return res.status(403).json({
                message: 'This account role cannot change a password'
            });
        }

        const user = await UserModel.findById(req.user.id).select('+password');
        if (!user) {
            return res.status(404).json({
                message: 'Account not found'
            });
        }

        const passwordIsHashed = /^\$2[aby]\$\d{2}\$/.test(user.password);
        const currentPasswordMatches = passwordIsHashed
            ? await bcrypt.compare(currentPassword, user.password)
            : currentPassword === user.password;
        if (!currentPasswordMatches) {
            return res.status(400).json({
                message: 'Current password is incorrect'
            });
        }

        user.password = newPassword;
        user.passwordChangedAt = new Date();
        await user.save();

        res.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_CLEAR_OPTIONS);
        return res.status(200).json({
            message: 'Password changed successfully. Please sign in again.'
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: error.message
            });
        }
        return res.status(500).json({
            message: 'Password could not be changed'
        });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_CLEAR_OPTIONS);
    return res.status(200).json({
        message: 'Logout successful'
    });
};

const getCurrentUser = async (req, res) => {
    try {
        const UserModel = getUserModel(req.user.role);
        if (!UserModel) {
            return res.status(403).json({
                message: 'Invalid user role'
            });
        }

        const user = await UserModel.findById(req.user.id)
            .select('-password -passwordChangedAt');
        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({
            message: 'Current user fetched successfully',
            user
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Could not fetch the current user'
        });
    }
};

module.exports = {
    loginUser,
    registerStudent,
    changeOwnPassword,
    logoutUser,
    getCurrentUser
};
