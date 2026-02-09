const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/rbac");
const ctrl = require("../controllers/analytics.controller");

router.get("/analytics/overview", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.overview);
router.get("/analytics/sales", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.salesTrend);
router.get("/analytics/deliveries", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.deliveryTrend);
router.get("/analytics/inventory", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.inventoryHealth);

module.exports = router;
