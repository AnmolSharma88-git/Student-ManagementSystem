const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const authController = require('../controllers/authController');
const facultyController = require('../controllers/facultyController');
const courseController = require('../controllers/courseController');
const Student = require('../model/student');
const Faculty = require('../model/faculty');
const Course = require('../model/course');
const authMiddleware = require('../middleware/authMiddleware');
const csrfOriginMiddleware = require('../middleware/csrfOriginMiddleware');
const {
    AUTH_COOKIE_NAME,
    AUTH_COOKIE_OPTIONS,
    AUTH_COOKIE_CLEAR_OPTIONS
} = require('../config/authCookie');

test('auth cookie defaults support direct production API calls but stay lax locally', () => {
    const configScript = `
        const { AUTH_COOKIE_OPTIONS } = require('./config/authCookie');
        process.stdout.write(JSON.stringify(AUTH_COOKIE_OPTIONS));
    `;
    const loadCookieOptions = (nodeEnv) => JSON.parse(execFileSync(
        process.execPath,
        ['-e', configScript],
        {
            cwd: path.resolve(__dirname, '..'),
            env: {
                ...process.env,
                NODE_ENV: nodeEnv,
                AUTH_COOKIE_SAME_SITE: '',
                AUTH_COOKIE_SECURE: ''
            },
            encoding: 'utf8'
        }
    ));

    const productionOptions = loadCookieOptions('production');
    assert.equal(productionOptions.sameSite, 'none');
    assert.equal(productionOptions.secure, true);

    const localOptions = loadCookieOptions('development');
    assert.equal(localOptions.sameSite, 'lax');
    assert.equal(localOptions.secure, false);
});

function createResponse() {
    return {
        statusCode: 200,
        body: null,
        setCookie: null,
        clearedCookie: null,
        status(statusCode) {
            this.statusCode = statusCode;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
        cookie(name, value, options) {
            this.setCookie = { name, value, options };
            return this;
        },
        clearCookie(name, options) {
            this.clearedCookie = { name, options };
            return this;
        }
    };
}

test('public registration always creates a student with only supported fields', async () => {
    const originalCreate = Student.create;
    let received;
    Student.create = async (values) => {
        received = values;
        return {
            toObject: () => ({ ...values, _id: 'student-id', password: 'stored-hash' })
        };
    };

    try {
        const response = createResponse();
        await authController.registerStudent({
            body: {
                name: 'Student Example',
                email: 'student@example.edu',
                password: 'PassWord1!',
                phone: 1234567890,
                dob: '2004-01-02',
                gender: 'other',
                address: 'Example address',
                department: 'computer science',
                semester: 1,
                admissionDate: '2025-08-01',
                role: 'admin',
                employeeId: 123456
            }
        }, response);

        assert.equal(response.statusCode, 201);
        assert.equal(received.role, 'student');
        assert.equal(Object.hasOwn(received, 'employeeId'), false);
        assert.equal(response.body.student.role, 'student');
        assert.equal(Object.hasOwn(response.body.student, 'password'), false);
    } finally {
        Student.create = originalCreate;
    }
});

test('password changes verify the authenticated user and current password for every account model', async () => {
    const originalStudentFindById = Student.findById;
    const originalFacultyFindById = Faculty.findById;

    try {
        for (const role of ['student', 'faculty', 'admin']) {
            let saveCount = 0;
            const user = {
                password: await bcrypt.hash('Current1!', 4),
                async save() {
                    this.password = await bcrypt.hash(this.password, 4);
                    this.passwordChangedAt = new Date();
                    saveCount += 1;
                }
            };
            const model = role === 'student' ? Student : Faculty;
            model.findById = (id) => {
                assert.equal(id, 'authenticated-user-id');
                return ({
                select: async (selection) => {
                    assert.equal(selection, '+password');
                    return user;
                }
                });
            };

            const response = createResponse();
            await authController.changeOwnPassword({
                user: { id: 'authenticated-user-id', role },
                body: {
                    currentPassword: 'Current1!',
                    newPassword: 'NewPass2!',
                    userId: 'another-user-id'
                }
            }, response);

            assert.equal(response.statusCode, 200);
            assert.equal(saveCount, 1);
            assert.equal(await bcrypt.compare('NewPass2!', user.password), true);
            assert.equal(await bcrypt.compare('Current1!', user.password), false);
            assert.equal(Object.hasOwn(response.body, 'password'), false);
            assert.equal(response.clearedCookie.name, AUTH_COOKIE_NAME);
        }
    } finally {
        Student.findById = originalStudentFindById;
        Faculty.findById = originalFacultyFindById;
    }
});

test('login accepts the new password and rejects the previous password', async () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalFindOne = Student.findOne;
    process.env.JWT_SECRET = 'unit-test-secret-not-for-production';
    const user = {
        _id: 'student-id',
        name: 'Student Example',
        email: 'student@example.edu',
        role: 'student',
        password: await bcrypt.hash('NewPass2!', 4)
    };
    Student.findOne = (query) => {
        assert.deepEqual(query, { email: 'student@example.edu' });
        return {
            select: async (selection) => {
                assert.equal(selection, '+password');
                return user;
            }
        };
    };

    try {
        const successfulResponse = createResponse();
        await authController.loginUser({
            body: { email: user.email, password: 'NewPass2!', role: 'student' }
        }, successfulResponse);

        assert.equal(successfulResponse.statusCode, 200);
        assert.equal(Object.hasOwn(successfulResponse.body, 'token'), false);
        assert.equal(Object.hasOwn(successfulResponse.body.user, 'password'), false);
        assert.equal(successfulResponse.setCookie.name, AUTH_COOKIE_NAME);
        assert.ok(successfulResponse.setCookie.value);
        assert.equal(successfulResponse.setCookie.options.httpOnly, true);
        assert.equal(successfulResponse.setCookie.options.maxAge, AUTH_COOKIE_OPTIONS.maxAge);

        const previousPasswordResponse = createResponse();
        await authController.loginUser({
            body: { email: user.email, password: 'Current1!', role: 'student' }
        }, previousPasswordResponse);

        assert.equal(previousPasswordResponse.statusCode, 401);
    } finally {
        Student.findOne = originalFindOne;
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    }
});

test('logout clears the authentication cookie with matching scope options', () => {
    const response = createResponse();
    authController.logoutUser({}, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.message, 'Logout successful');
    assert.equal(response.clearedCookie.name, AUTH_COOKIE_NAME);
    assert.deepEqual(response.clearedCookie.options, AUTH_COOKIE_CLEAR_OPTIONS);
});

test('wrong current password does not save a new password', async () => {
    const originalFindById = Student.findById;
    let saveCount = 0;
    const user = {
        password: await bcrypt.hash('Current1!', 4),
        async save() {
            saveCount += 1;
        }
    };
    Student.findById = () => ({ select: async () => user });

    try {
        const response = createResponse();
        await authController.changeOwnPassword({
            user: { id: 'authenticated-user-id', role: 'student' },
            body: { currentPassword: 'Wrong1!', newPassword: 'NewPass2!' }
        }, response);

        assert.equal(response.statusCode, 400);
        assert.equal(saveCount, 0);
    } finally {
        Student.findById = originalFindById;
    }
});

test('password-change authentication rejects requests without a token', async () => {
    const response = createResponse();
    let nextCalled = false;

    await authMiddleware(
        { headers: {} },
        response,
        () => { nextCalled = true; },
    );

    assert.equal(response.statusCode, 401);
    assert.equal(nextCalled, false);
});

test('student and faculty schemas reject weak passwords', async () => {
    const records = [
        new Student({
            name: 'Student Example',
            email: 'student@example.edu',
            password: 'weak',
            phone: 1234567890,
            dob: '2004-01-02',
            gender: 'other',
            address: 'Example address',
            department: 'computer science',
            semester: 1,
            admissionDate: '2025-08-01'
        }),
        new Faculty({
            name: 'Faculty Example',
            email: 'faculty@example.edu',
            password: 'weak',
            phone: 1234567891,
            employeeId: 123456,
            specialization: 'Computer science',
            department: 'computer science'
        })
    ];

    for (const record of records) {
        await assert.rejects(record.validate(), (error) => {
            assert.ok(error.errors.password);
            return true;
        });
    }
});

test('optional student enrollment numbers have a sparse unique index', () => {
    const enrollmentIndex = Student.schema.indexes().find(
        ([keys]) => keys.enrollementNumber === 1,
    );

    assert.ok(enrollmentIndex);
    assert.equal(enrollmentIndex[1].unique, true);
    assert.equal(enrollmentIndex[1].sparse, true);
});

test('password-change timestamp rejects JWTs issued before the change', async () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalFindById = Student.findById;
    process.env.JWT_SECRET = 'unit-test-secret-not-for-production';
    const issuedAt = Math.floor(Date.now() / 1000) - 60;
    const token = jwt.sign(
        { id: 'authenticated-user-id', role: 'student', iat: issuedAt },
        process.env.JWT_SECRET,
        { expiresIn: '2d' },
    );
    Student.findById = () => ({
        select: async (selection) => {
            assert.equal(selection, '+passwordChangedAt');
            return {
                role: 'student',
                passwordChangedAt: new Date((issuedAt + 1) * 1000)
            };
        }
    });

    try {
        const response = createResponse();
        let nextCalled = false;
        await authMiddleware(
            { headers: {}, cookies: { [AUTH_COOKIE_NAME]: token } },
            response,
            () => { nextCalled = true; },
        );

        assert.equal(response.statusCode, 401);
        assert.equal(nextCalled, false);
    } finally {
        Student.findById = originalFindById;
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    }
});

test('a JWT issued in the same second as a password change remains usable', async () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalFindById = Student.findById;
    process.env.JWT_SECRET = 'unit-test-secret-not-for-production';
    const issuedAt = Math.floor(Date.now() / 1000);
    const token = jwt.sign(
        { id: 'authenticated-user-id', role: 'student', iat: issuedAt },
        process.env.JWT_SECRET,
        { expiresIn: '2d' },
    );
    Student.findById = () => ({
        select: async () => ({
            role: 'student',
            passwordChangedAt: new Date(issuedAt * 1000 + 500)
        })
    });

    try {
        const response = createResponse();
        let nextCalled = false;
        await authMiddleware(
            { headers: {}, cookies: { [AUTH_COOKIE_NAME]: token } },
            response,
            () => { nextCalled = true; },
        );

        assert.equal(response.statusCode, 200);
        assert.equal(nextCalled, true);
    } finally {
        Student.findById = originalFindById;
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    }
});

test('role changes invalidate JWTs with stale role claims', async () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalFindById = Faculty.findById;
    process.env.JWT_SECRET = 'unit-test-secret-not-for-production';
    const token = jwt.sign(
        { id: 'faculty-id', role: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: '2d' },
    );
    Faculty.findById = () => ({
        select: async () => ({ role: 'faculty' })
    });

    try {
        const response = createResponse();
        let nextCalled = false;
        await authMiddleware(
            { headers: {}, cookies: { [AUTH_COOKIE_NAME]: token } },
            response,
            () => { nextCalled = true; },
        );

        assert.equal(response.statusCode, 401);
        assert.equal(nextCalled, false);
    } finally {
        Faculty.findById = originalFindById;
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    }
});

test('authentication ignores Authorization headers and reads only the cookie', async () => {
    const originalSecret = process.env.JWT_SECRET;
    const originalFindById = Student.findById;
    process.env.JWT_SECRET = 'unit-test-secret-not-for-production';
    const token = jwt.sign(
        { id: 'student-id', role: 'student' },
        process.env.JWT_SECRET,
        { expiresIn: '2d' },
    );

    try {
        const response = createResponse();
        let nextCalled = false;
        await authMiddleware(
            { headers: { authorization: `Bearer ${token}` } },
            response,
            () => { nextCalled = true; },
        );

        assert.equal(response.statusCode, 401);
        assert.equal(nextCalled, false);
    } finally {
        Student.findById = originalFindById;
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    }
});

test('authentication rejects invalid and expired cookie tokens', async () => {
    const originalSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'unit-test-secret-not-for-production';
    const expiredToken = jwt.sign(
        {
            id: 'student-id',
            role: 'student',
            exp: Math.floor(Date.now() / 1000) - 10
        },
        process.env.JWT_SECRET,
    );

    try {
        for (const token of ['not-a-jwt', expiredToken]) {
            const response = createResponse();
            let nextCalled = false;
            await authMiddleware(
                { headers: {}, cookies: { [AUTH_COOKIE_NAME]: token } },
                response,
                () => { nextCalled = true; },
            );
            assert.equal(response.statusCode, 401);
            assert.equal(nextCalled, false);
        }
    } finally {
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    }
});

test('CSRF origin middleware allows configured origins and blocks untrusted or missing origins', () => {
    const middleware = csrfOriginMiddleware(['http://localhost:5173']);
    const allowedResponse = createResponse();
    let allowedNextCalled = false;
    middleware(
        { method: 'POST', headers: { origin: 'http://localhost:5173' } },
        allowedResponse,
        () => { allowedNextCalled = true; },
    );
    assert.equal(allowedNextCalled, true);

    let refererNextCalled = false;
    middleware(
        { method: 'PUT', headers: { referer: 'http://localhost:5173/profile' } },
        createResponse(),
        () => { refererNextCalled = true; },
    );
    assert.equal(refererNextCalled, true);

    for (const headers of [
        { origin: 'https://attacker.example' },
        {},
    ]) {
        const response = createResponse();
        let nextCalled = false;
        middleware(
            { method: 'POST', headers },
            response,
            () => { nextCalled = true; },
        );
        assert.equal(response.statusCode, 403);
        assert.equal(nextCalled, false);
    }
});

test('public faculty reads select only approved profile fields', async () => {
    const originalFind = Faculty.find;
    const originalFindOne = Faculty.findOne;
    Faculty.find = (filter) => {
        assert.deepEqual(filter, { role: 'faculty' });
        return {
            select: async (projection) => {
                assert.equal(projection, 'name department specialization');
                return [{ _id: 'faculty-id', name: 'Public Faculty' }];
            }
        };
    };
    Faculty.findOne = (filter) => {
        assert.deepEqual(filter, { _id: 'faculty-id', role: 'faculty' });
        return {
            select: async (projection) => {
                assert.equal(projection, 'name department specialization');
                return { _id: 'faculty-id', name: 'Public Faculty' };
            }
        };
    };

    try {
        const listResponse = createResponse();
        await facultyController.getAllFaculty({}, listResponse);
        assert.equal(listResponse.statusCode, 200);

        const detailResponse = createResponse();
        await facultyController.getFacultyById({ params: { id: 'faculty-id' } }, detailResponse);
        assert.equal(detailResponse.statusCode, 200);
        assert.equal(Object.hasOwn(detailResponse.body, 'email'), false);
    } finally {
        Faculty.find = originalFind;
        Faculty.findOne = originalFindOne;
    }
});

test('public course reads select only catalogue fields', async () => {
    const originalFind = Course.find;
    const originalFindById = Course.findById;
    Course.find = () => ({
        select: async (projection) => {
            assert.equal(projection, 'courseName courseCode department semester description');
            return [{ _id: 'course-id', courseName: 'Public Course' }];
        }
    });
    Course.findById = () => ({
        select: async (projection) => {
            assert.equal(projection, 'courseName courseCode department semester description');
            return { _id: 'course-id', courseName: 'Public Course' };
        }
    });

    try {
        const listResponse = createResponse();
        await courseController.getAllCourses({}, listResponse);
        assert.equal(listResponse.statusCode, 200);

        const detailResponse = createResponse();
        await courseController.getCourseById({ params: { id: 'course-id' } }, detailResponse);
        assert.equal(detailResponse.statusCode, 200);
    } finally {
        Course.find = originalFind;
        Course.findById = originalFindById;
    }
});
