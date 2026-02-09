const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/rbac");
const ctrl = require("../controllers/admin.deliveries.controller");

router.get("/admin/deliveries", requireAuth, requireAnyRole(["ADMIN"]), ctrl.listDeliveries);
router.patch("/admin/deliveries/:orderId/status", requireAuth, requireAnyRole(["ADMIN"]), ctrl.updateDeliveryStatus);

module.exports = router;
