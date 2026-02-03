const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { requireRole } = require("../middleware/roles");
const {
    salesSummary,
    ordersByStatus,
    deliveryPerformance,
    lowStock,
} = require("../controllers/dashboard.controller");

const router = express.Router();

router.use(requireAuth, requireRole("ADMIN"));

router.get("/sales-summary", salesSummary);
router.get("/orders-by-status", ordersByStatus);
router.get("/delivery-performance", deliveryPerformance);
router.get("/low-stock", lowStock);

module.exports = router;
