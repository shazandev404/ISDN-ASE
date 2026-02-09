const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { requireRole, requireAnyRole } = require("../middleware/roles");
const { createOrder, acceptOrder, rejectOrder, listOrders } = require("../controllers/orders.controller");

const router = express.Router();

router.get("/",
    requireAuth,
    requireAnyRole(["CUSTOMER", "RDC_STAFF", "LOGISTICS_OFFICER", "HO_STAFF", "ADMIN"]),
    listOrders
);

router.post("/", requireAuth, createOrder);

// Use POST for accept/reject as per frontend code Step 2.4
router.post("/:id/accept", requireAuth, requireRole("ADMIN", "RDC_STAFF"), acceptOrder);
router.post("/:id/reject", requireAuth, requireRole("ADMIN", "RDC_STAFF"), rejectOrder);

module.exports = router;
