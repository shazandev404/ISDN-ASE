const pool = require("../db");

/**
 * GET /api/v1/dashboard/sales-summary
 */
async function salesSummary(req, res, next) {
    try {
        const { from, to } = req.query;

        const params = [];
        let where = "WHERE status = 'PAID'";

        if (from) {
            params.push(from);
            where += ` AND paid_at >= $${params.length}`;
        }

        if (to) {
            params.push(to);
            where += ` AND paid_at <= $${params.length}`;
        }

        const result = await pool.query(
            `SELECT
         COUNT(*) AS paid_invoices,
         COALESCE(SUM(total_amount), 0) AS total_revenue
       FROM isdn.invoices
       ${where}`,
            params
        );

        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/v1/dashboard/orders-by-status
 */
async function ordersByStatus(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT status, COUNT(*)::int AS count
       FROM isdn.orders
       GROUP BY status
       ORDER BY status`
        );

        res.json({ success: true, data: result.rows });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/v1/dashboard/delivery-performance
 */
async function deliveryPerformance(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT
         COUNT(*)::int AS total_deliveries,
         COUNT(*) FILTER (WHERE status = 'DELAYED')::int AS delayed_deliveries
       FROM isdn.deliveries`
        );

        const row = result.rows[0];
        const delayRate =
            row.total_deliveries === 0
                ? 0
                : ((row.delayed_deliveries / row.total_deliveries) * 100).toFixed(2);

        res.json({
            success: true,
            data: {
                ...row,
                delay_rate_percent: Number(delayRate),
            },
        });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/v1/dashboard/low-stock
 */
async function lowStock(req, res, next) {
    try {
        const threshold = Number(req.query.threshold || 20);

        const result = await pool.query(
            `SELECT
         p.name,
         i.qty_available,
         r.code AS rdc_code
       FROM isdn.inventory i
       JOIN isdn.products p ON p.id = i.product_id
       JOIN isdn.rdcs r ON r.id = i.rdc_id
       WHERE i.qty_available < $1
       ORDER BY i.qty_available ASC`,
            [threshold]
        );

        res.json({ success: true, data: result.rows });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    salesSummary,
    ordersByStatus,
    deliveryPerformance,
    lowStock,
};
