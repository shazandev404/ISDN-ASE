const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { listProducts, getProduct } = require("../controllers/products.controller");

const router = express.Router();

router.get("/", requireAuth, listProducts);
router.get("/:id", requireAuth, getProduct);

module.exports = router;
