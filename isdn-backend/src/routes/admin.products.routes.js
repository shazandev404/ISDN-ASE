const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { requireAnyRole } = require("../middleware/rbac");
const upload = require("../middleware/upload");
const ctrl = require("../controllers/admin.products.controller");

router.get("/admin/products", requireAuth, requireAnyRole(["ADMIN"]), ctrl.listProducts);
router.post("/admin/products", requireAuth, requireAnyRole(["ADMIN"]), upload.single('image'), ctrl.createProduct);
router.patch("/admin/products/:id", requireAuth, requireAnyRole(["ADMIN"]), upload.single('image'), ctrl.updateProduct);
// optional
router.delete("/admin/products/:id", requireAuth, requireAnyRole(["ADMIN"]), ctrl.deleteProduct);

module.exports = router;
