const pool = require("../db");

function bad(res, code, message, status = 400) {
    return res.status(status).json({ success: false, error: { code, message } });
}
function toInt(v, d) { v = Number(v); return Number.isFinite(v) ? Math.trunc(v) : d; }

async function listDeliveries(req, res, next) {
    try {
        const status = req.query.status ? String(req.query.status).toUpperCase() : null;
        const rdcId = req.query.rdcId ? String(req.query.rdcId) : null;
        const qText = req.query.q ? String(req.query.q).trim() : null;

        const limit = Math.min(200, Math.max(1, toInt(req.query.limit, 50)));
        const offset = Math.max(0, toInt(req.query.offset, 0));

        const where = [];
        const params = [];
        let i = 1;

        if (status) { where.push(`d.status = $${i++}`); params.push(status); }
        if (rdcId) { where.push(`d.rdc_id = $${i++}`); params.push(rdcId); }

        if (qText) {
            // supports searching by order_id prefix OR invoice_no if needed later
            where.push(`(CAST(d.order_id AS text) ILIKE $${i++})`);
            params.push(`%${qText}%`);
        }

        const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

        const sql = `
      SELECT
        d.id,
        d.order_id,
        d.status,
        d.scheduled_date,
        d.updated_at,
        d.rdc_id,
        r.code AS rdc_code,
        r.name AS rdc_name
      FROM isdn.deliveries d
      LEFT JOIN isdn.rdcs r ON r.id = d.rdc_id
      ${whereSql}
      ORDER BY d.updated_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

        const out = await pool.query(sql, params);
        res.json({ success: true, data: out.rows });
    } catch (e) { next(e); }
}

async function updateDeliveryStatus(req, res, next) {
    try {
        const orderId = req.params.orderId;
        const { status, notes } = req.body;

        if (!status) return bad(res, "BAD_REQUEST", "status is required");

        const st = String(status).toUpperCase().trim();

        // Must match your enum: CREATED/SCHEDULED/OUT_FOR_DELIVERY/DELIVERED/DELAYED/FAILED
        const allowed = new Set(["CREATED", "SCHEDULED", "OUT_FOR_DELIVERY", "DELIVERED", "DELAYED", "FAILED"]);
        if (!allowed.has(st)) return bad(res, "BAD_REQUEST", "Invalid delivery status");

        const upd = await pool.query(
            `UPDATE isdn.deliveries
       SET status = $1,
           notes = COALESCE($2, notes),
           updated_at = now()
       WHERE order_id = $3
       RETURNING order_id, status, scheduled_date, updated_at, rdc_id, notes`,
            [st, notes ?? null, orderId]
        );

        if (!upd.rowCount) return bad(res, "NOT_FOUND", "Delivery not found", 404);

        // Optional: create notification to customer when status changes
        // (If you already have notifications service, we can add it later)

        res.json({ success: true, data: upd.rows[0] });
    } catch (e) { next(e); }
}

module.exports = { listDeliveries, updateDeliveryStatus };
