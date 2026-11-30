const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function normalizeOrigin(value) {
    try {
        return new URL(value).origin;
    } catch {
        return null;
    }
}

function csrfOriginMiddleware(allowedOrigins) {
    const allowed = new Set(allowedOrigins.map(normalizeOrigin).filter(Boolean));

    return function validateRequestOrigin(req, res, next) {
        if (SAFE_METHODS.has(req.method)) return next();

        const originHeader = req.headers.origin;
        const refererHeader = req.headers.referer;
        const requestOrigin = typeof originHeader === 'string'
            ? normalizeOrigin(originHeader)
            : typeof refererHeader === 'string'
                ? normalizeOrigin(refererHeader)
                : null;

        if (!requestOrigin || !allowed.has(requestOrigin)) {
            return res.status(403).json({
                message: 'Request origin is not allowed'
            });
        }

        return next();
    };
}

module.exports = csrfOriginMiddleware;
