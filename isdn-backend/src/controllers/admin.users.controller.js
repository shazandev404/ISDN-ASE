const pool = require("../db");
const bcrypt = require("bcrypt");

function bad(res, code, message, status = 400) {
    return res.status(status).json({ success: false, error: { code, message } });
}

async function listUsers(req, res, next) {
    try {
        const scope = String(req.query.scope || "").toLowerCase(); // customers | staff | all

        let where = "";
        if (scope === "customers") where = "WHERE r.name = 'CUSTOMER'";
        else if (scope === "staff") where = "WHERE r.name <> 'CUSTOMER'";

        const q = `
      SELECT
        u.id,
        u.name,
        u.email,
        r.name AS role,
        u.rdc_id,
        u.status,
        u.created_at
      FROM isdn.users u
      JOIN isdn.roles r ON r.id = u.role_id
      ${where}
      ORDER BY u.created_at DESC
      LIMIT 200
    `;
        const out = await pool.query(q);
        res.json({ success: true, data: out.rows });
    } catch (e) { next(e); }
}

async function createUser(req, res, next) {
    try {
        const { name, email, password, role, rdcId } = req.body;

        if (!name || !email || !password || !role)
            return bad(res, "BAD_REQUEST", "name, email, password, role are required");

        const roleRow = await pool.query(`SELECT id FROM isdn.roles WHERE name = $1`, [role]);
        if (roleRow.rowCount === 0) return bad(res, "BAD_REQUEST", "Invalid role");

        // If staff roles, rdcId required
        const staffRoles = new Set(["RDC_STAFF", "LOGISTICS_OFFICER"]);
        if (staffRoles.has(role) && !rdcId)
            return bad(res, "BAD_REQUEST", "rdcId is required for staff roles");

        const exists = await pool.query(`SELECT 1 FROM isdn.users WHERE email = $1`, [email]);
        if (exists.rowCount) return bad(res, "DUPLICATE", "Email already registered", 409);

        const hash = await bcrypt.hash(password, 10);

        const ins = await pool.query(
            `INSERT INTO isdn.users (name, email, password_hash, role_id, rdc_id, status)
       VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
       RETURNING id, name, email, rdc_id`,
            [name, email, hash, roleRow.rows[0].id, rdcId || null]
        );

        res.json({
            success: true,
            data: { user: { ...ins.rows[0], role } },
        });
    } catch (e) { next(e); }
}

async function assignRdc(req, res, next) {
    try {
        const userId = req.params.id;
        const { rdcId } = req.body;
        if (!rdcId) return bad(res, "BAD_REQUEST", "rdcId is required");

        // Ensure user exists
        const u = await pool.query(`SELECT id FROM isdn.users WHERE id = $1`, [userId]);
        if (!u.rowCount) return bad(res, "NOT_FOUND", "User not found", 404);

        // Ensure rdc exists
        const r = await pool.query(`SELECT id FROM isdn.rdcs WHERE id = $1`, [rdcId]);
        if (!r.rowCount) return bad(res, "BAD_REQUEST", "Invalid rdcId");

        await pool.query(`UPDATE isdn.users SET rdc_id = $1, updated_at = now() WHERE id = $2`, [rdcId, userId]);

        res.json({ success: true, data: { id: userId, rdcId } });
    } catch (e) { next(e); }
}

async function resetPassword(req, res, next) {
    try {
        const userId = req.params.id;
        const { newPassword } = req.body;
        if (!newPassword || String(newPassword).length < 8)
            return bad(res, "BAD_REQUEST", "newPassword must be at least 8 characters");

        const u = await pool.query(`SELECT id FROM isdn.users WHERE id = $1`, [userId]);
        if (!u.rowCount) return bad(res, "NOT_FOUND", "User not found", 404);

        const hash = await bcrypt.hash(newPassword, 10);
        await pool.query(
            `UPDATE isdn.users SET password_hash = $1, updated_at = now() WHERE id = $2`,
            [hash, userId]
        );

        res.json({ success: true, data: { id: userId, reset: true } });
    } catch (e) { next(e); }
}

module.exports = { listUsers, createUser, assignRdc, resetPassword };
