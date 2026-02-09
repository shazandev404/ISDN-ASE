const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const [type, token] = header.split(" ");

    if (type !== "Bearer" || !token) {
        return res.status(401).json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Missing or invalid token" },
        });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        // Enforce critical claims
        if (!payload.userId || !payload.role) {
            throw new Error("Incomplete token claims");
        }

        req.user = payload; // { userId, role, iat, exp }
        next();
    } catch {
        return res.status(401).json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Invalid or expired token" },
        });
    }
}



function requireRole(...roles) {
    return (req, res, next) => {
        // Normalize req.user.role to uppercase for consistent checking
        const userRole = (req.user?.role || "").toUpperCase();
        const allowedRoles = roles.map(r => r.toUpperCase());

        console.log("Checking role:", req.user?.role, "Normalized:", userRole, "Expected:", allowedRoles);

        if (!req.user || !allowedRoles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                error: { code: "FORBIDDEN", message: "Insufficient permissions" },
            });
        }
        next();
    };
}

module.exports = { requireAuth, requireRole };
