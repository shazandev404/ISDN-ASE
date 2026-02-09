const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/rbac");
const ctrl = require("../controllers/admin.users.controller");

router.get("/admin/users", requireAuth, requireAnyRole(["ADMIN"]), ctrl.listUsers);
router.post("/admin/users", requireAuth, requireAnyRole(["ADMIN"]), ctrl.createUser);
router.patch("/admin/users/:id/rdc", requireAuth, requireAnyRole(["ADMIN"]), ctrl.assignRdc);
router.post("/admin/users/:id/reset-password", requireAuth, requireAnyRole(["ADMIN"]), ctrl.resetPassword);

module.exports = router;
