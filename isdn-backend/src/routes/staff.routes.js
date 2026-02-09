const express = require("express");
const { getStaffKpis } = require("../controllers/staff.controller");
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/roles");

const router = express.Router();

// GET /api/v1/staff/kpis
router.get(
    "/kpis",
    requireAuth,
    requireAnyRole(["RDC_STAFF", "LOGISTICS_OFFICER", "HO_STAFF", "ADMIN"]),
    getStaffKpis
);

module.exports = router;
