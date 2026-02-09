function requireRole(...allowedRoles) {
    return (req, res, next) => {
        const role = req.user?.role;

        if (!role) {
            return res.status(401).json({
                success: false,
                error: { code: "UNAUTHORIZED", message: "Missing user role" },
            });
        }

        if (!allowedRoles.includes(role)) {
            return res.status(403).json({
                success: false,
                error: { code: "FORBIDDEN", message: "Insufficient permissions" },
            });
        }

        next();
    };
}

function requireAnyRole(roles = []) {
    return (req, res, next) => {
        const role = String(req.user?.role || "").toUpperCase();

        // Flatten allowed roles in case they are passed as nested arrays
        const allowed = roles.flat().map(r => String(r).toUpperCase());

        if (!allowed.includes(role)) {
            return res.status(403).json({
                success: false,
                error: { code: "FORBIDDEN", message: "Insufficient permissions" }
            });
        }
        next();
    };
}

module.exports = { requireRole, requireAnyRole };
