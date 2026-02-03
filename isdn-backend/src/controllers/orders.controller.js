const { z } = require("zod");
const pool = require("../db");

const createOrderSchema = z.object({
  rdcId: z.string().uuid(),
  items: z.array(
    z.object({
      productId: z.string().uuid(),
      qty: z.number().int().positive(),
    })
  ).min(1),
});

async function createOrder(req, res, next) {
  try {
    const body = createOrderSchema.parse(req.body);
    const userId = req.user.userId;

    // Get customer id
    const customerRes = await pool.query(
      `SELECT id FROM isdn.customers WHERE user_id = $1`,
      [userId]
    );

    if (customerRes.rowCount === 0) {
      return res.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "Not a customer" },
      });
    }

    const customerId = customerRes.rows[0].id;

    await pool.query("BEGIN");

    const orderRes = await pool.query(
      `INSERT INTO isdn.orders (customer_id, rdc_id)
       VALUES ($1, $2)
       RETURNING id`,
      [customerId, body.rdcId]
    );

    const orderId = orderRes.rows[0].id;
    let total = 0;

    for (const item of body.items) {
      const priceRes = await pool.query(
        `SELECT unit_price FROM isdn.products WHERE id = $1 AND status='ACTIVE'`,
        [item.productId]
      );

      if (priceRes.rowCount === 0) {
        throw new Error("Invalid product");
      }

      const price = priceRes.rows[0].unit_price;
      const lineTotal = price * item.qty;
      total += lineTotal;

      await pool.query(
        `INSERT INTO isdn.order_items
         (order_id, product_id, qty, unit_price_locked, line_total)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, item.productId, item.qty, price, lineTotal]
      );
    }

    await pool.query(
      `UPDATE isdn.orders
       SET total_amount = $1
       WHERE id = $2`,
      [total, orderId]
    );

    await pool.query("COMMIT");

    res.status(201).json({
      success: true,
      data: { orderId, totalAmount: total },
    });
  } catch (err) {
    await pool.query("ROLLBACK").catch(() => { });
    next(err);
  }
}

async function acceptOrder(req, res, next) {
  const orderId = req.params.id;

  try {
    await pool.query("BEGIN");

    // 1. Lock order row
    const orderRes = await pool.query(
      `SELECT id, rdc_id, status
       FROM isdn.orders
       WHERE id = $1
       FOR UPDATE`,
      [orderId]
    );

    if (orderRes.rowCount === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Order not found" },
      });
    }

    if (orderRes.rows[0].status !== "SUBMITTED") {
      await pool.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_STATE", message: "Order cannot be accepted" },
      });
    }

    const rdcId = orderRes.rows[0].rdc_id;

    // 2. Get order items
    const itemsRes = await pool.query(
      `SELECT product_id, qty
       FROM isdn.order_items
       WHERE order_id = $1`,
      [orderId]
    );

    // 3. Check & deduct inventory
    for (const item of itemsRes.rows) {
      const invRes = await pool.query(
        `SELECT id, qty_available
         FROM isdn.inventory
         WHERE rdc_id = $1 AND product_id = $2
         FOR UPDATE`,
        [rdcId, item.product_id]
      );

      if (
        invRes.rowCount === 0 ||
        invRes.rows[0].qty_available < item.qty
      ) {
        await pool.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          error: {
            code: "INSUFFICIENT_STOCK",
            message: "Not enough inventory",
          },
        });
      }

      // deduct
      await pool.query(
        `UPDATE isdn.inventory
         SET qty_available = qty_available - $1
         WHERE id = $2`,
        [item.qty, invRes.rows[0].id]
      );

      // stock movement
      await pool.query(
        `INSERT INTO isdn.stock_movements
         (rdc_id, product_id, movement_type, qty_change, reason, reference_type, reference_id)
         VALUES ($1, $2, 'SALE', $3, 'Order accepted', 'ORDER', $4)`,
        [rdcId, item.product_id, -item.qty, orderId]
      );
    }

    // 4. Update order status
    await pool.query(
      `UPDATE isdn.orders
       SET status = 'ACCEPTED', decided_at = now()
       WHERE id = $1`,
      [orderId]
    );

    // 5. Create invoice (simple invoice number)
    const totalRes = await pool.query(
      `SELECT total_amount FROM isdn.orders WHERE id = $1`,
      [orderId]
    );

    const totalAmount = totalRes.rows[0].total_amount;

    // Example invoice number: INV-20260201-<6 chars>
    const invoiceNo = `INV-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${orderId.slice(0, 6).toUpperCase()}`;

    await pool.query(
      `INSERT INTO isdn.invoices (order_id, invoice_no, total_amount, status)
       VALUES ($1, $2, $3, 'ISSUED')`,
      [orderId, invoiceNo, totalAmount]
    );

    // 6. Create delivery record
    // 6. Create delivery record (auto-create if not exists)
    await pool.query(
      `INSERT INTO isdn.deliveries (order_id, rdc_id, status, scheduled_date, created_at, updated_at)
       SELECT $1, $2, 'SCHEDULED', now() + interval '1 day', now(), now()
       WHERE NOT EXISTS (
         SELECT 1 FROM isdn.deliveries WHERE order_id = $1
       )`,
      [orderId, rdcId]
    );

    // Notify customer: order accepted
    const userRes = await pool.query(
      `SELECT user_id FROM isdn.customers WHERE id = (SELECT customer_id FROM isdn.orders WHERE id = $1)`,
      [orderId]
    );

    const customerUserId = userRes.rows[0].user_id;

    await pool.query(
      `INSERT INTO isdn.notifications (user_id, title, message, event_type)
       VALUES ($1, $2, $3, 'ORDER_ACCEPTED')`,
      [
        customerUserId,
        "Order Accepted",
        `Your order ${orderId.slice(0, 8)} has been accepted by the RDC.`,
      ]
    );

    await pool.query("COMMIT");

    res.json({ success: true, data: { orderId, status: "ACCEPTED" } });
  } catch (err) {
    await pool.query("ROLLBACK").catch(() => { });
    next(err);
  }
}

async function listMyOrders(req, res, next) {
  try {
    const userId = req.user.userId;

    const customerRes = await pool.query(
      `SELECT id FROM isdn.customers WHERE user_id = $1`,
      [userId]
    );

    if (customerRes.rowCount === 0) {
      return res.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "Not a customer" },
      });
    }

    const customerId = customerRes.rows[0].id;

    const result = await pool.query(
      `SELECT o.id AS order_id,
              o.status,
              o.total_amount,
              o.created_at,
              o.decided_at,
              i.invoice_no,
              i.status AS invoice_status,
              i.paid_at
       FROM isdn.orders o
       LEFT JOIN isdn.invoices i ON i.order_id = o.id
       WHERE o.customer_id = $1
       ORDER BY o.created_at DESC`,
      [customerId]
    );

    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { createOrder, acceptOrder, listMyOrders };
