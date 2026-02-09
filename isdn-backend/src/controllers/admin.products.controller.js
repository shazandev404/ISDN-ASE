const pool = require("../db");

function bad(res, code, message, status = 400) {
    return res.status(status).json({ success: false, error: { code, message } });
}

function asStatus(v, fallback = "ACTIVE") {
    const s = String(v || "").toUpperCase().trim();
    return s || fallback;
}

async function listProducts(req, res, next) {
    try {
        // show=all includes inactive
        const show = String(req.query.show || "active").toLowerCase(); // active | all
        // "WHERE" clause construction can be cleaner but sufficient for now
        let where = "";
        if (show !== "all") {
            where = "WHERE p.status = 'ACTIVE'";
        }

        const q = `
        SELECT
            p.id, p.sku, p.name, p.category_id, c.name AS category_name,
            p.unit_price, p.status, p.image_url, p.image_alt, p.created_at, p.updated_at
        FROM isdn.products p
        JOIN isdn.categories c ON c.id = p.category_id
        ${where}
        ORDER BY p.created_at DESC
        LIMIT 500
        `;
        const out = await pool.query(q);
        res.json({ success: true, data: out.rows });
    } catch (e) {
        next(e);
    }
}

async function createProduct(req, res, next) {
    try {
        const { sku, name, categoryId, unitPrice, status, imageAlt } = req.body;
        const imageUrl = req.file ? `/uploads/products/${req.file.filename}` : null;

        if (!name || !categoryId || unitPrice == null) {
            return bad(res, "BAD_REQUEST", "name, categoryId, unitPrice are required");
        }

        // Ensure category exists
        const cat = await pool.query(`SELECT id FROM isdn.categories WHERE id = $1`, [categoryId]);
        if (!cat.rowCount) return bad(res, "BAD_REQUEST", "Invalid categoryId");

        // Optional SKU uniqueness if you want
        if (sku) {
            const ex = await pool.query(`SELECT 1 FROM isdn.products WHERE sku = $1`, [sku]);
            if (ex.rowCount) {
                return bad(res, "DUPLICATE", "SKU already exists", 409);
            }
        }

        const st = asStatus(status, "ACTIVE");

        console.log(`Creating product with image: ${imageUrl}`);

        const ins = await pool.query(
            `INSERT INTO isdn.products (sku, name, category_id, unit_price, status, image_url, image_alt)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, sku, name, category_id, unit_price, status, image_url, image_alt, created_at`,
            [sku || null, name, categoryId, unitPrice, st, imageUrl, imageAlt || null]
        );

        res.json({ success: true, data: ins.rows[0] });
    } catch (e) {
        next(e);
    }
}

async function updateProduct(req, res, next) {
    try {
        const id = req.params.id;
        const { sku, name, categoryId, unitPrice, status, imageAlt } = req.body;
        const imageUrl = req.file ? `/uploads/products/${req.file.filename}` : undefined;

        const exists = await pool.query(`SELECT id FROM isdn.products WHERE id = $1`, [id]);
        if (!exists.rowCount) {
            return bad(res, "NOT_FOUND", "Product not found", 404);
        }

        // Validate category if provided
        if (categoryId) {
            const cat = await pool.query(`SELECT id FROM isdn.categories WHERE id = $1`, [categoryId]);
            if (!cat.rowCount) return bad(res, "BAD_REQUEST", "Invalid categoryId");
        }

        const st = status != null ? asStatus(status) : null;

        // Dynamic update query
        const updates = [];
        const values = [];
        let i = 1;

        if (sku !== undefined) { updates.push(`sku = $${i++}`); values.push(sku || null); }
        if (name !== undefined) { updates.push(`name = $${i++}`); values.push(name); }
        if (categoryId !== undefined) { updates.push(`category_id = $${i++}`); values.push(categoryId); }
        if (unitPrice !== undefined) { updates.push(`unit_price = $${i++}`); values.push(unitPrice); }
        if (status !== undefined) { updates.push(`status = $${i++}`); values.push(st); }
        if (imageUrl !== undefined) { updates.push(`image_url = $${i++}`); values.push(imageUrl); }
        if (imageAlt !== undefined) { updates.push(`image_alt = $${i++}`); values.push(imageAlt || null); }

        updates.push(`updated_at = now()`);
        values.push(id);

        const q = `
            UPDATE isdn.products
            SET ${updates.join(", ")}
            WHERE id = $${i}
            RETURNING id, sku, name, category_id, unit_price, status, image_url, image_alt, updated_at
        `;

        const out = await pool.query(q, values);

        res.json({ success: true, data: out.rows[0] });
    } catch (e) {
        next(e);
    }
}

// Soft delete: set INACTIVE (recommended)
async function deleteProduct(req, res, next) {
    try {
        const id = req.params.id;

        const out = await pool.query(
            `UPDATE isdn.products
       SET status = 'INACTIVE', updated_at = now()
       WHERE id = $1
       RETURNING id, status`,
            [id]
        );

        if (!out.rowCount) return bad(res, "NOT_FOUND", "Product not found", 404);
        res.json({ success: true, data: out.rows[0] });
    } catch (e) { next(e); }
}

module.exports = { listProducts, createProduct, updateProduct, deleteProduct };
