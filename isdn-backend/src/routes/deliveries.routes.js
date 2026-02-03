const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { requireRole } = require("../middleware/roles");
const { updateDelivery, getTracking } = require("../controllers/deliveries.controller");

const router = express.Router();

// staff updates delivery
router.patch("/:orderId", requireAuth, requireRole("ADMIN", "LOGISTICS"), updateDelivery);

// customer tracks delivery
router.get("/:orderId", requireAuth, getTracking);

module.exports = router;
