function allowRoles(allowedRoles) {
    return function (req, res, next) {
        if (!req.user) {
            return res.status(401).json({ 
                message: "Please login first" 
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "You don't have permission to access this operation"
            });
        }

        next();
    };
}

module.exports = allowRoles;