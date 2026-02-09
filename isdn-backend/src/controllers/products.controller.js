const pool = require("../db");

async function listProducts(req, res, next) {
  try {
    const { categoryId, q, status } = req.query;

    const conditions = [];
    const values = [];
    let i = 1;

    if (categoryId) {
      conditions.push(`p.category_id = $${i++}`);
      values.push(categoryId);
    }

    if (status) {
      conditions.push(`p.status = $${i++}`);
      values.push(status);
    }

    if (q) {
      conditions.push(`(p.name ILIKE $${i} OR p.sku ILIKE $${i})`);
      values.push(`%${q}%`);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
      `SELECT p.id, p.sku, p.name, p.unit_price, p.status, p.image_url,
              c.name AS category
       FROM isdn.products p
       LEFT JOIN isdn.categories c ON c.id = p.category_id
       ${where}
       ORDER BY p.name ASC`,
      values
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT p.id, p.sku, p.name, p.unit_price, p.status, p.image_url,
              c.name AS category
       FROM isdn.products p
       LEFT JOIN isdn.categories c ON c.id = p.category_id
       WHERE p.id = $1
       LIMIT 1`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Product not found" },
      });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { listProducts, getProduct };
