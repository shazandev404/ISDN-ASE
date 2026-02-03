const pool = require("../db");

async function listCategories(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT id, name
       FROM isdn.categories
       ORDER BY name ASC`
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { listCategories };
