const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { listMyNotifications, markAsRead } = require("../controllers/notifications.controller");

const router = express.Router();

router.get("/", requireAuth, listMyNotifications);
router.patch("/:id/read", requireAuth, markAsRead);

module.exports = router;
