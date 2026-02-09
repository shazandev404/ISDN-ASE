const pool = require("../db");

/*
 * GET /api/v1/stock/requests
 * Returns list of stock transfer requests related to the current user's RDC.
 * - Outgoing: Requests made BY this RDC (to_rdc_id = my_rdc)
 * - Incoming: Requests made TO this RDC (from_rdc_id = my_rdc)
 */
exports.getTransferRequests = async (req, res, next) => {
    try {
        const rdcId = req.user.rdcId;
        if (!rdcId) {
            return res.status(400).json({ success: false, error: "User not assigned to an RDC" });
        }

        const result = await pool.query(
            `
      SELECT 
        st.id,
        st.product_id,
        p.name as product_name,
        c.name as category,
        st.quantity,
        st.status,
        st.requested_at as created_at,
        st.to_rdc_id as requesting_rdc_id,
        r_req.name as requesting_rdc_name,
        st.from_rdc_id as source_rdc_id,
        r_src.name as source_rdc_name,
        CASE 
          WHEN st.to_rdc_id = $1 THEN 'OUTGOING'
          WHEN st.from_rdc_id = $1 THEN 'INCOMING'
        END as direction
      FROM isdn.stock_transfers st
      JOIN isdn.products p ON st.product_id = p.id
      LEFT JOIN isdn.categories c ON p.category_id = c.id
      JOIN isdn.rdcs r_req ON st.to_rdc_id = r_req.id
      JOIN isdn.rdcs r_src ON st.from_rdc_id = r_src.id
      WHERE st.to_rdc_id = $1 OR st.from_rdc_id = $1
      ORDER BY st.requested_at DESC
      `,
            [rdcId]
        );

        res.json({ success: true, data: result.rows });
    } catch (err) {
        next(err);
    }
};

/*
 * POST /api/v1/stock/requests
 * Create a new stock transfer request.
 * Body: { productId, sourceRdcId, quantity }
 */
exports.createTransferRequest = async (req, res, next) => {
    try {
        const { productId, sourceRdcId, quantity } = req.body;
        const requestingRdcId = req.user.rdcId;
        const userId = req.user.userId;

        if (!requestingRdcId || requestingRdcId === "undefined") {
            return res.status(400).json({ success: false, error: "User not assigned to an RDC" });
        }
        if (!userId || userId === "undefined") {
            return res.status(401).json({ success: false, error: "Invalid user authentication" });
        }
        if (!productId || !sourceRdcId || !quantity) {
            return res.status(400).json({ success: false, error: "Product, Source RDC, and Quantity are required" });
        }
        if (requestingRdcId === sourceRdcId) {
            return res.status(400).json({ success: false, error: "Cannot request stock from own RDC" });
        }

        const result = await pool.query(
            `INSERT INTO isdn.stock_transfers (product_id, to_rdc_id, from_rdc_id, quantity, requested_by, status, requested_at)
       VALUES ($1, $2, $3, $4, $5, 'PENDING', NOW())
       RETURNING *`,
            [productId, requestingRdcId, sourceRdcId, quantity, userId]
        );

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (err) {
        next(err);
    }
};

/*
 * PATCH /api/v1/stock/requests/:id
 * Approve or Reject a request.
 * Body: { status: 'APPROVED' | 'REJECTED' }
 * Only the SOURCE RDC (from_rdc_id) can approve/reject.
 */
exports.updateTransferStatus = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { status } = req.body;
        const rdcId = req.user.rdcId;
        const userId = req.user.userId;

        if (!rdcId) {
            return res.status(400).json({ success: false, error: "User not assigned to an RDC" });
        }

        const decision = String(status || "").toUpperCase().trim();
        if (!['APPROVED', 'REJECTED'].includes(decision)) {
            client.release();
            return res.status(400).json({ success: false, error: "Invalid status" });
        }

        await client.query("BEGIN");

        // Lock transfer row
        const tr = await client.query(
            "SELECT * FROM isdn.stock_transfers WHERE id = $1 FOR UPDATE",
            [id]
        );

        if (tr.rowCount === 0) {
            await client.query("ROLLBACK");
            client.release();
            return res.status(404).json({ success: false, error: "Request not found" });
        }

        const transfer = tr.rows[0];

        // Authorization: Only the FROM RDC (Source) can manage this request
        if (transfer.from_rdc_id !== rdcId) {
            await client.query("ROLLBACK");
            client.release();
            return res.status(403).json({ success: false, error: "Not authorized to manage this request" });
        }

        if (transfer.status !== 'PENDING') {
            await client.query("ROLLBACK");
            client.release();
            return res.status(400).json({ success: false, error: `Request is already ${transfer.status}` });
        }

        if (decision === 'REJECTED') {
            const upd = await client.query(
                "UPDATE isdn.stock_transfers SET status = 'REJECTED', approved_by = $2, approved_at = NOW() WHERE id = $1 RETURNING *",
                [id, userId]
            );
            await client.query("COMMIT");
            client.release();
            return res.json({ success: true, message: "Request REJECTED", data: upd.rows[0] });
        }

        // APPROVED Logic
        const qty = Number(transfer.quantity);

        // 1. Lock Source Inventory
        const srcInv = await client.query(
            "SELECT qty_available FROM isdn.inventory WHERE rdc_id = $1 AND product_id = $2 FOR UPDATE",
            [transfer.from_rdc_id, transfer.product_id]
        );

        const srcQty = srcInv.rowCount ? Number(srcInv.rows[0].qty_available) : 0;
        if (srcQty < qty) {
            await client.query("ROLLBACK");
            client.release();
            return res.status(400).json({ success: false, error: `Insufficient stock (Have ${srcQty}, Need ${qty})` });
        }

        // 2. Deduct from Source
        await client.query(
            "UPDATE isdn.inventory SET qty_available = qty_available - $1 WHERE rdc_id = $2 AND product_id = $3",
            [qty, transfer.from_rdc_id, transfer.product_id]
        );

        // 3. Add to Requesting RDC (Upsert)
        await client.query(
            `INSERT INTO isdn.inventory (rdc_id, product_id, qty_available)
             VALUES ($1, $2, $3)
             ON CONFLICT (rdc_id, product_id)
             DO UPDATE SET qty_available = isdn.inventory.qty_available + EXCLUDED.qty_available`,
            [transfer.to_rdc_id, transfer.product_id, qty]
        );

        // 4. Update Status
        const upd = await client.query(
            "UPDATE isdn.stock_transfers SET status = 'APPROVED', approved_by = $2, approved_at = NOW() WHERE id = $1 RETURNING *",
            [id, userId]
        );

        await client.query("COMMIT");
        client.release();
        res.json({ success: true, message: "Request APPROVED", data: upd.rows[0] });

    } catch (err) {
        try { await client.query("ROLLBACK"); } catch { }
        client.release();
        next(err);
    }
};

/*
 * GET /api/v1/stock/rdcs
 * Returns list of RDCs available for transfer (excluding current user's RDC).
 */
exports.getOtherRdcs = async (req, res, next) => {
    try {
        const rdcId = req.user.rdcId;

        // If user has an RDC (staff), exclude it. If not (admin), show all.
        const query = rdcId
            ? "SELECT id, name, location FROM isdn.rdcs WHERE id != $1 ORDER BY name"
            : "SELECT id, name, location FROM isdn.rdcs ORDER BY name";
        const params = rdcId ? [rdcId] : [];

        const result = await pool.query(query, params);
        res.json({ success: true, data: result.rows });
    } catch (err) {
        next(err);
    }
}
