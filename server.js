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

app.use('/api/students', studentRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/auth', authRoutes);

async function startServer() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Database Connected');

        app.listen(PORT, () => {
            console.log(`Server Started at port ${PORT}`);
        });
    } catch (error) {
        console.error('Connection failed:', error.message);
    }
}

startServer();
module.exports = app;