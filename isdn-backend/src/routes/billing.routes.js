const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/rbac");
const ctrl = require("../controllers/billing.controller");

// ADMIN + HO_STAFF
router.get("/summary", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.summary);
router.get("/invoices", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.listInvoices);
router.get("/invoices/:invoiceNo", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.invoiceDetail);
router.get("/payments", requireAuth, requireAnyRole(["ADMIN", "HO_STAFF"]), ctrl.listPayments);

module.exports = router;
