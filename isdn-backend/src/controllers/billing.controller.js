const pool = require("../db");

function bad(res, code, message, status = 400) {
    return res.status(status).json({ success: false, error: { code, message } });
}
function toInt(v, d) { v = Number(v); return Number.isFinite(v) ? Math.trunc(v) : d; }

function parseDateOrNull(s) {
    if (!s) return null;
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : s; // keep as string for SQL parameter
}

async function summary(req, res, next) {
    try {
        const days = Math.max(1, toInt(req.query.days, 30));

        const q = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM isdn.invoices WHERE issued_at >= now() - ($1 || ' days')::interval) AS invoices_issued,
        (SELECT COUNT(*)::int FROM isdn.invoices WHERE paid_at IS NOT NULL AND paid_at >= now() - ($1 || ' days')::interval) AS invoices_paid,
        (SELECT COUNT(*)::int FROM isdn.invoices WHERE paid_at IS NULL) AS invoices_outstanding,
        (SELECT COALESCE(SUM(total_amount),0)::numeric(12,2) FROM isdn.invoices WHERE paid_at IS NOT NULL AND paid_at >= now() - ($1 || ' days')::interval) AS revenue
    `, [days]);

        res.json({ success: true, data: { days, ...q.rows[0] } });
    } catch (e) { next(e); }
}

async function listInvoices(req, res, next) {
    try {
        const status = req.query.status ? String(req.query.status).toUpperCase() : null; // ISSUED/PAID
        const from = parseDateOrNull(req.query.from);
        const to = parseDateOrNull(req.query.to);

        const limit = Math.min(200, Math.max(1, toInt(req.query.limit, 50)));
        const offset = Math.max(0, toInt(req.query.offset, 0));

        const where = [];
        const params = [];
        let i = 1;

        if (status) { where.push(`i.status = $${i++}`); params.push(status); }
        if (from) { where.push(`i.issued_at >= $${i++}::timestamptz`); params.push(from); }
        if (to) { where.push(`i.issued_at <= $${i++}::timestamptz`); params.push(to); }

        const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

        const sql = `
      SELECT
        i.id,
        i.invoice_no,
        i.order_id,
        i.status,
        i.total_amount,
        i.issued_at,
        i.paid_at
      FROM isdn.invoices i
      ${whereSql}
      ORDER BY COALESCE(i.paid_at, i.issued_at) DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
        const out = await pool.query(sql, params);
        res.json({ success: true, data: out.rows });
    } catch (e) { next(e); }
}

async function invoiceDetail(req, res, next) {
    try {
        const invoiceNo = req.params.invoiceNo;

        const inv = await pool.query(`
      SELECT id, invoice_no, order_id, status, total_amount, issued_at, paid_at
      FROM isdn.invoices
      WHERE invoice_no = $1
    `, [invoiceNo]);

        if (!inv.rowCount) return bad(res, "NOT_FOUND", "Invoice not found", 404);

        const invoice = inv.rows[0];

        const pay = await pool.query(`
      SELECT
        id, method, status, amount, transaction_ref,
        initiated_at, completed_at, failure_reason
      FROM isdn.payments
      WHERE invoice_id = $1
      ORDER BY initiated_at DESC
    `, [invoice.id]);

        res.json({ success: true, data: { invoice, payments: pay.rows } });
    } catch (e) { next(e); }
}

async function listPayments(req, res, next) {
    try {
        const status = req.query.status ? String(req.query.status).toUpperCase() : null;
        const method = req.query.method ? String(req.query.method).toUpperCase() : null;
        const from = parseDateOrNull(req.query.from);
        const to = parseDateOrNull(req.query.to);

        const limit = Math.min(200, Math.max(1, toInt(req.query.limit, 50)));
        const offset = Math.max(0, toInt(req.query.offset, 0));

        const where = [];
        const params = [];
        let i = 1;

        if (status) { where.push(`p.status = $${i++}`); params.push(status); }
        if (method) { where.push(`p.method = $${i++}`); params.push(method); }
        if (from) { where.push(`p.initiated_at >= $${i++}::timestamptz`); params.push(from); }
        if (to) { where.push(`p.initiated_at <= $${i++}::timestamptz`); params.push(to); }

        const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

        const sql = `
      SELECT
        p.id,
        p.invoice_id,
        i.invoice_no,
        p.method,
        p.status,
        p.amount,
        p.transaction_ref,
        p.initiated_at,
        p.completed_at,
        p.failure_reason
      FROM isdn.payments p
      JOIN isdn.invoices i ON i.id = p.invoice_id
      ${whereSql}
      ORDER BY COALESCE(p.completed_at, p.initiated_at) DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
        const out = await pool.query(sql, params);
        res.json({ success: true, data: out.rows });
    } catch (e) { next(e); }
}

module.exports = { summary, listInvoices, invoiceDetail, listPayments };
