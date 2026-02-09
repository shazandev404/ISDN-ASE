const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { requireRole, requireAnyRole } = require("../middleware/roles");
const { updateDelivery, getTracking, addGpsPoint } = require("../controllers/deliveries.controller");

const router = express.Router();

// staff updates delivery
router.patch("/:orderId",
    requireAuth,
    requireAnyRole(["RDC_STAFF", "LOGISTICS_OFFICER", "HO_STAFF", "ADMIN"]),
    updateDelivery
);

// Add GPS
router.post(
    "/:orderId/gps",
    requireAuth,
    requireAnyRole(["RDC_STAFF", "LOGISTICS_OFFICER", "HO_STAFF", "ADMIN"]),
    addGpsPoint
);

// customer tracks delivery
router.get("/:orderId", requireAuth, getTracking);

module.exports = router;
