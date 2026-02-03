const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { listCategories } = require("../controllers/categories.controller");

const router = express.Router();

router.get("/", requireAuth, listCategories);

module.exports = router;
