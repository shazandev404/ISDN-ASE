function requireAnyRole(roles = []) {
    const allowed = new Set(roles.map(r => String(r).toUpperCase()));

    return (req, res, next) => {
        const role = String(req.user?.role || "").toUpperCase();

        if (!role) {
            return res.status(401).json({
                success: false,
                error: { code: "UNAUTHORIZED", message: "Missing user role" },
            });
        }

        if (!allowed.has(role)) {
            return res.status(403).json({
                success: false,
                error: { code: "FORBIDDEN", message: "Insufficient permissions" },
            });
        }

        next();
    };
}

module.exports = { requireAnyRole };
