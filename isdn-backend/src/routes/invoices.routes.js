const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { payInvoice } = require("../controllers/invoices.controller");

const router = express.Router();

// mock pay invoice
router.post("/:invoiceNo/pay", requireAuth, payInvoice);

module.exports = router;
