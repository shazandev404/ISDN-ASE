const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/roles");
const { getAdminDashboard } = require("../controllers/admin.controller");

router.get(
    "/admin/dashboard",
    requireAuth,
    requireAnyRole(["ADMIN"]),
    getAdminDashboard
);

module.exports = router;
