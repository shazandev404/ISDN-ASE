const pool = require("../db");

async function getStaffKpis(req, res, next) {
    try {
        const role = String(req.user.role || "").toUpperCase();
        const rdcId = req.user.rdcId || req.query.rdcId;

        // Ensure Staff/Logistics have RDC assignment
        if ((role === "RDC_STAFF" || role === "LOGISTICS_OFFICER") && !rdcId) {
            return res.status(400).json({
                success: false,
                error: { code: "BAD_REQUEST", message: "Staff user has no RDC assignment." },
            });
        }

        const lowThreshold = Number(req.query.low || 20);

        // Calculate pending orders (SUBMITTED status)
        const pendingQ = await pool.query(
            `SELECT COUNT(*)::int AS pending_orders
       FROM isdn.orders
       WHERE rdc_id = $1 AND status = 'SUBMITTED'`,
            [rdcId]
        );

        // Calculate low stock items
        const lowQ = await pool.query(
            `SELECT COUNT(*)::int AS low_stock_items
       FROM isdn.inventory
       WHERE rdc_id = $1 AND qty_available <= $2`,
            [rdcId, lowThreshold]
        );

        return res.json({
            success: true,
            data: {
                pendingOrders: pendingQ.rows[0].pending_orders,
                lowStockItems: lowQ.rows[0].low_stock_items,
                lowThreshold,
            },
        });
    } catch (e) {
        next(e);
    }
}

module.exports = { getStaffKpis };
