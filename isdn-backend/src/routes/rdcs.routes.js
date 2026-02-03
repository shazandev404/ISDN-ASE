const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { listRDCs } = require("../controllers/rdcs.controller");

const router = express.Router();
router.get("/", requireAuth, listRDCs);

module.exports = router;
