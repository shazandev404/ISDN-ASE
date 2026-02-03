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
        req.user = payload; // { userId, role, iat, exp }
        next();
    } catch {
        return res.status(401).json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "Invalid token" },
        });
    }
}

module.exports = { requireAuth };
