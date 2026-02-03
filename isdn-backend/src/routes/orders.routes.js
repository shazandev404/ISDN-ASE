const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { requireRole } = require("../middleware/roles");
const { createOrder, acceptOrder, listMyOrders } = require("../controllers/orders.controller");

const router = express.Router();

router.get("/", requireAuth, listMyOrders);
router.post("/", requireAuth, createOrder);
router.patch("/:id/accept", requireAuth, requireRole("ADMIN", "RDC_STAFF"), acceptOrder);

module.exports = router;
