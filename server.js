require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const dns = require('dns');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const studentRoutes = require('./routes/studentRoutes');
const courseRoutes = require('./routes/courseRoutes');
const facultyRoutes = require('./routes/facultyRoutes');
const authRoutes = require('./routes/authRoutes');
const csrfOriginMiddleware = require('./middleware/csrfOriginMiddleware');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const app = express();
const PORT = process.env.PORT || 3000;
let databaseConnection;

async function connectToDatabase() {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is not configured');
    }

    if (mongoose.connection.readyState === 1) return;

    if (!databaseConnection || mongoose.connection.readyState === 0) {
        databaseConnection = mongoose.connect(process.env.MONGODB_URI).catch((error) => {
            databaseConnection = null;
            throw error;
        });
    }

    await databaseConnection;
}

const frontendOrigins = (process.env.FRONTEND_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

if (frontendOrigins.length > 0) {
    app.use(cors({
        origin: (origin, callback) => callback(null, !origin || frontendOrigins.includes(origin)),
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type'],
        credentials: true,
        maxAge: 86400
    }));
}

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use('/api', csrfOriginMiddleware(frontendOrigins));
app.use('/api', async (req, res, next) => {
    try {
        await connectToDatabase();
    } catch (error) {
        console.error('Database connection failed:', error.name);
        return res.status(503).json({
            message: 'Database is temporarily unavailable'
        });
    }
    return next();
});

app.use('/', (req, res) => {
    res.status(200).json({ message: 'Welcome to the Student Management System API' });
});

app.use('/api/students', studentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/auth', authRoutes);

async function startServer() {
    await connectToDatabase();
    console.log('Database Connected');

    app.listen(PORT, () => {
        console.log(`Server Started at port ${PORT}`);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error('Connection failed:', error.name);
        process.exitCode = 1;
    });
}

module.exports = app;