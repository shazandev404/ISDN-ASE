const pool = require("../db");

function toInt(v, def) { v = Number(v); return Number.isFinite(v) ? Math.trunc(v) : def; }

async function overview(req, res, next) {
    try {
        const days = toInt(req.query.days, 30);

        const q = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM isdn.orders WHERE created_at >= now() - ($1 || ' days')::interval) AS orders_last_n_days,
        (SELECT COALESCE(SUM(total_amount),0)::numeric(12,2) FROM isdn.orders WHERE created_at >= now() - ($1 || ' days')::interval) AS order_value_last_n_days,
        (SELECT COUNT(*)::int FROM isdn.invoices WHERE paid_at IS NOT NULL AND paid_at >= now() - ($1 || ' days')::interval) AS paid_invoices_last_n_days,
        (SELECT COALESCE(SUM(total_amount),0)::numeric(12,2) FROM isdn.invoices WHERE paid_at IS NOT NULL AND paid_at >= now() - ($1 || ' days')::interval) AS revenue_last_n_days,
        (SELECT COUNT(*)::int FROM isdn.deliveries WHERE updated_at >= now() - ($1 || ' days')::interval) AS deliveries_updated_last_n_days
    `, [days]);

        res.json({ success: true, data: { days, ...q.rows[0] } });
    } catch (e) { next(e); }
}

async function salesTrend(req, res, next) {
    try {
        const days = toInt(req.query.days, 30);

        // Orders per day + order value per day
        const orders = await pool.query(`
      SELECT
        to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS orders,
        COALESCE(SUM(total_amount),0)::numeric(12,2) AS order_value
      FROM isdn.orders
      WHERE created_at >= now() - ($1 || ' days')::interval
      GROUP BY 1
      ORDER BY 1
    `, [days]);

        // Paid revenue per day (paid invoices)
        const revenue = await pool.query(`
      SELECT
        to_char(date_trunc('day', paid_at), 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS paid_invoices,
        COALESCE(SUM(total_amount),0)::numeric(12,2) AS revenue
      FROM isdn.invoices
      WHERE paid_at IS NOT NULL
        AND paid_at >= now() - ($1 || ' days')::interval
      GROUP BY 1
      ORDER BY 1
    `, [days]);

        res.json({ success: true, data: { days, orders: orders.rows, revenue: revenue.rows } });
    } catch (e) { next(e); }
}

async function deliveryTrend(req, res, next) {
    try {
        const days = toInt(req.query.days, 30);

        // Delivery status counts in window
        const status = await pool.query(`
      SELECT status, COUNT(*)::int AS count
      FROM isdn.deliveries
      WHERE updated_at >= now() - ($1 || ' days')::interval
      GROUP BY status
      ORDER BY status
    `, [days]);

        // Delivered rate over window
        const totals = await pool.query(`
      SELECT
        COUNT(*)::int AS total,
        SUM(CASE WHEN status='DELIVERED' THEN 1 ELSE 0 END)::int AS delivered,
        SUM(CASE WHEN status='DELAYED' THEN 1 ELSE 0 END)::int AS delayed,
        SUM(CASE WHEN status='FAILED' THEN 1 ELSE 0 END)::int AS failed
      FROM isdn.deliveries
      WHERE updated_at >= now() - ($1 || ' days')::interval
    `, [days]);

        res.json({ success: true, data: { days, status: status.rows, totals: totals.rows[0] } });
    } catch (e) { next(e); }
}

async function inventoryHealth(req, res, next) {
    try {
        const low = toInt(req.query.low, 20);

        // Low stock by RDC
        const byRdc = await pool.query(`
      SELECT
        r.code AS rdc_code,
        r.name AS rdc_name,
        COUNT(*)::int AS low_items
      FROM isdn.inventory i
      JOIN isdn.rdcs r ON r.id = i.rdc_id
      WHERE i.qty_available <= $1
      GROUP BY r.code, r.name
      ORDER BY low_items DESC, r.code
    `, [low]);

        // Top 10 low stock items overall
        const top = await pool.query(`
      SELECT
        r.code AS rdc_code,
        p.name AS product_name,
        i.qty_available
      FROM isdn.inventory i
      JOIN isdn.rdcs r ON r.id = i.rdc_id
      JOIN isdn.products p ON p.id = i.product_id
      WHERE i.qty_available <= $1
      ORDER BY i.qty_available ASC, r.code
      LIMIT 10
    `, [low]);

        res.json({ success: true, data: { low, lowByRdc: byRdc.rows, topLowItems: top.rows } });
    } catch (e) { next(e); }
}

module.exports = { overview, salesTrend, deliveryTrend, inventoryHealth };
