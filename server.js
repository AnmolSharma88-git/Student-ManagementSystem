require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const dns = require('dns');

const studentRoutes = require('./routes/studentRoutes');
const courseRoutes = require('./routes/courseRoutes');
const facultyRoutes = require('./routes/facultyRoutes');
const authRoutes = require('./routes/authRoutes');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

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
