const express = require("express");
const { getInventory } = require("../controllers/inventory.controller");
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/roles");

const router = express.Router();

// Allow RDC_STAFF, LOGISTICS_OFFICER, HO_STAFF, ADMIN to view inventory
router.get(
    "/",
    requireAuth,
    requireAnyRole(["RDC_STAFF", "LOGISTICS_OFFICER", "HO_STAFF", "ADMIN"]),
    getInventory
);

router.post(
    "/add",
    requireAuth,
    requireAnyRole(["RDC_STAFF", "ADMIN"]),
    require("../controllers/inventory.controller").addStock
);

module.exports = router;
