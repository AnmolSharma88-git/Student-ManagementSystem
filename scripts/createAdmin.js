require('dotenv').config();

const dns = require('dns');
const mongoose = require('mongoose');
const Faculty = require('../model/faculty');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const requiredVariables = [
    'MONGODB_URI',
    'ADMIN_BOOTSTRAP_CONFIRM',
    'ADMIN_NAME',
    'ADMIN_EMAIL',
    'ADMIN_PASSWORD',
    'ADMIN_PHONE',
    'ADMIN_EMPLOYEE_ID',
    'ADMIN_SPECIALIZATION',
    'ADMIN_DEPARTMENT'
];

async function main() {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('Admin bootstrap is disabled in production');
    }

    const missingVariables = requiredVariables.filter((name) => !process.env[name]);
    if (missingVariables.length > 0) {
        throw new Error(`Missing required environment variables: ${missingVariables.join(', ')}`);
    }
    if (process.env.ADMIN_BOOTSTRAP_CONFIRM !== 'CREATE_LOCAL_ADMIN') {
        throw new Error('Set ADMIN_BOOTSTRAP_CONFIRM=CREATE_LOCAL_ADMIN to confirm this local operation');
    }

    const phone = Number(process.env.ADMIN_PHONE);
    const employeeId = Number(process.env.ADMIN_EMPLOYEE_ID);
    const experience = Number(process.env.ADMIN_EXPERIENCE || 0);
    if (!/^\d{10}$/.test(process.env.ADMIN_PHONE) || !/^\d{6}$/.test(process.env.ADMIN_EMPLOYEE_ID)) {
        throw new Error('ADMIN_PHONE must be 10 digits and ADMIN_EMPLOYEE_ID must be 6 digits');
    }
    if (!Number.isFinite(experience) || experience < 0) {
        throw new Error('ADMIN_EXPERIENCE must be a non-negative number');
    }

    await mongoose.connect(process.env.MONGODB_URI);

    try {
        const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
        let admin = await Faculty.findOne({ email });
        if (!admin) {
            admin = new Faculty({ email });
        }

        admin.name = process.env.ADMIN_NAME;
        admin.password = process.env.ADMIN_PASSWORD;
        admin.phone = phone;
        admin.employeeId = employeeId;
        admin.specialization = process.env.ADMIN_SPECIALIZATION;
        admin.department = process.env.ADMIN_DEPARTMENT;
        admin.experience = experience;
        admin.role = 'admin';
        admin.passwordChangedAt = new Date();
        await admin.save();

        console.log(`Admin account ready for ${admin.email}`);
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error('Admin bootstrap failed:', error.message);
    process.exitCode = 1;
});
