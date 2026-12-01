const AUTH_COOKIE_NAME = 'campusly_access';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2d';

function durationToMilliseconds(duration) {
    const match = /^(\d+)(s|m|h|d)$/.exec(duration);
    if (!match) {
        throw new Error('JWT_EXPIRES_IN must be a positive number followed by s, m, h, or d');
    }

    const amount = Number(match[1]);
    const multipliers = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000
    };
    const milliseconds = amount * multipliers[match[2]];

    if (!Number.isSafeInteger(milliseconds) || milliseconds <= 0) {
        throw new Error('JWT_EXPIRES_IN must be a positive, safe duration');
    }

    return milliseconds;
}

const isProduction = process.env.NODE_ENV === 'production';
const sameSite = (
    process.env.AUTH_COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax')
).toLowerCase();
if (!['strict', 'lax', 'none'].includes(sameSite)) {
    throw new Error('AUTH_COOKIE_SAME_SITE must be strict, lax, or none');
}

const secure = isProduction || process.env.AUTH_COOKIE_SECURE === 'true';

if (sameSite === 'none' && !secure) {
    throw new Error('AUTH_COOKIE_SAME_SITE=none requires a Secure cookie');
}

const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/'
};

if (process.env.AUTH_COOKIE_DOMAIN) {
    cookieOptions.domain = process.env.AUTH_COOKIE_DOMAIN;
}

const AUTH_COOKIE_OPTIONS = {
    ...cookieOptions,
    maxAge: durationToMilliseconds(JWT_EXPIRES_IN)
};

module.exports = {
    AUTH_COOKIE_NAME,
    AUTH_COOKIE_OPTIONS,
    AUTH_COOKIE_CLEAR_OPTIONS: cookieOptions,
    JWT_EXPIRES_IN
};
