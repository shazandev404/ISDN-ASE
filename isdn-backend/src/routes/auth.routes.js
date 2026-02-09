const express = require("express");
const { registerCustomer, login, getMe } = require("../controllers/auth.controller");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post("/register", registerCustomer);
router.post("/login", login);
router.get("/me", requireAuth, getMe);

module.exports = router;
