const pool = require("../db");

async function listRDCs(req, res, next) {
    try {
        const result = await pool.query(
            `SELECT id, code, name
       FROM isdn.rdcs
       ORDER BY code ASC`
        );
        res.json({ success: true, data: result.rows });
    } catch (err) {
        next(err);
    }
}

module.exports = { listRDCs };
