const pool = require("../db");

/**
 * GET /api/v1/inventory
 * Scoped to the user's RDC
 */
async function getInventory(req, res, next) {
    try {
        const role = String(req.user.role || "").toUpperCase();
        const rdcIdFromToken = req.user.rdcId || null;

        // Staff must be RDC-scoped
        let rdcId = null;

        if (role === "RDC_STAFF" || role === "LOGISTICS_OFFICER") {
            if (!rdcIdFromToken) {
                return res.status(400).json({
                    success: false,
                    error: { code: "BAD_REQUEST", message: "Staff user has no RDC assignment." },
                });
            }
            rdcId = rdcIdFromToken;
        } else {
            // HO_STAFF / ADMIN can optionally query a specific rdc
            rdcId = req.query.rdcId || rdcIdFromToken;
            if (!rdcId) {
                return res.status(400).json({
                    success: false,
                    error: { code: "BAD_REQUEST", message: "rdcId is required for this role." },
                });
            }
        }

        const result = await pool.query(
            `SELECT 
                p.id AS product_id,
                p.name AS product_name, 
                p.sku, 
                c.name AS category,
                i.qty_available
             FROM isdn.inventory i
             JOIN isdn.products p ON p.id = i.product_id
             JOIN isdn.categories c ON c.id = p.category_id
             WHERE i.rdc_id = $1
             ORDER BY c.name, p.name`,
            [rdcId]
        );

        res.json({
            success: true,
            data: result.rows,
        });
    } catch (err) {
        next(err);
    }
}

async function addStock(req, res, next) {
    try {
        const { productId, quantity } = req.body;
        const rdcId = req.user.rdcId;

        if (!rdcId) return res.status(400).json({ success: false, error: "No RDC assigned" });
        if (!productId || !quantity || quantity <= 0) {
            return res.status(400).json({ success: false, error: "Invalid product or quantity" });
        }

        // Upsert to ensure inventory record exists
        const result = await pool.query(
            `INSERT INTO isdn.inventory (rdc_id, product_id, qty_available)
             VALUES ($1, $2, $3)
             ON CONFLICT (rdc_id, product_id)
             DO UPDATE SET qty_available = isdn.inventory.qty_available + EXCLUDED.qty_available
             RETURNING qty_available`,
            [rdcId, productId, quantity]
        );

        res.json({ success: true, newQty: result.rows[0].qty_available });
    } catch (err) {
        next(err);
    }
}

module.exports = { getInventory, addStock };
