const assert = require('node:assert/strict');
const test = require('node:test');

const app = require('../server');

test('exports the Express app and reports missing database configuration', async (context) => {
    assert.equal(typeof app, 'function');

    const originalMongoUri = process.env.MONGODB_URI;
    delete process.env.MONGODB_URI;

    const server = app.listen(0);
    context.after(async () => {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
        if (originalMongoUri === undefined) {
            delete process.env.MONGODB_URI;
        } else {
            process.env.MONGODB_URI = originalMongoUri;
        }
    });

    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/courses`);

    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), {
        message: 'Database is temporarily unavailable'
    });
});
