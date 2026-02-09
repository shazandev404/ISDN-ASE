const pool = require("../db");

async function getAdminDashboard(req, res, next) {
  try {
    // 1) System overview
    const sys = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM isdn.users) AS total_users,
        (SELECT COUNT(*)::int
         FROM isdn.users u
         JOIN isdn.roles r ON r.id = u.role_id
         WHERE r.name = 'CUSTOMER') AS customers,
        (SELECT COUNT(*)::int FROM isdn.orders) AS total_orders,
        (SELECT COUNT(*)::int FROM isdn.rdcs) AS total_rdcs
    `);

    // 2) Staff breakdown (counts per role)
    const staff = await pool.query(`
      SELECT r.name AS role, COUNT(*)::int AS count
      FROM isdn.users u
      JOIN isdn.roles r ON r.id = u.role_id
      WHERE r.name <> 'CUSTOMER'
      GROUP BY r.name
      ORDER BY r.name
    `);

    // 3) Paid invoices + revenue
    // NOTE: Use invoices.paid_at (confirmed in your DB)
    const revenue = await pool.query(`
      SELECT
        COUNT(*)::int AS paid_invoices,
        COALESCE(SUM(i.total_amount), 0)::numeric(12,2) AS total_revenue
      FROM isdn.invoices i
      WHERE i.paid_at IS NOT NULL
    `);

    // 4) Delivery performance
    const deliveries = await pool.query(`
      SELECT d.status, COUNT(*)::int AS count
      FROM isdn.deliveries d
      GROUP BY d.status
      ORDER BY d.status
    `);

    // 5) Recent paid invoices (top 5)
    const recentInvoices = await pool.query(`
      SELECT i.invoice_no, i.order_id, i.status, i.total_amount, i.paid_at
      FROM isdn.invoices i
      WHERE i.paid_at IS NOT NULL
      ORDER BY i.paid_at DESC
      LIMIT 5
    `);

    // 6) Recent deliveries (top 5)
    const recentDeliveries = await pool.query(`
      SELECT d.order_id, d.status, d.scheduled_date, d.updated_at
      FROM isdn.deliveries d
      ORDER BY d.updated_at DESC
      LIMIT 5
    `);

    // 7) Alerts (delayed + low stock)
    const alerts = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM isdn.deliveries WHERE status = 'DELAYED') AS delayed_deliveries,
        (SELECT COUNT(*)::int FROM isdn.inventory WHERE qty_available <= 20) AS low_stock_items
    `);

    return res.json({
      success: true,
      data: {
        system: sys.rows[0],
        staffByRole: staff.rows,
        revenue: revenue.rows[0],
        deliveryByStatus: deliveries.rows,
        recentPaidInvoices: recentInvoices.rows,
        recentDeliveries: recentDeliveries.rows,
        alerts: alerts.rows[0],
      },
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { getAdminDashboard };
