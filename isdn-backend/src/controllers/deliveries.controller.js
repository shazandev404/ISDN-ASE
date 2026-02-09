const { z } = require("zod");
const pool = require("../db");

const updateSchema = z.object({
  status: z.enum([
    "CREATED",
    "SCHEDULED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "DELAYED",
    "FAILED"
  ]),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

/**
 * Update delivery status + add GPS point
 * PATCH /api/v1/deliveries/:orderId
 */
async function updateDelivery(req, res, next) {
  const { orderId } = req.params;

  try {
    const body = updateSchema.parse(req.body);

    await pool.query("BEGIN");

    // Check delivery exists
    const delRes = await pool.query(
      `SELECT order_id
       FROM isdn.deliveries
       WHERE order_id = $1
       FOR UPDATE`,
      [orderId]
    );

    if (delRes.rowCount === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Delivery not found" },
      });
    }

    // Update delivery status
    await pool.query(
      `UPDATE isdn.deliveries
       SET status = $1, updated_at = now()
       WHERE order_id = $2`,
      [body.status, orderId]
    );

    // If delivery is complete, update order status too
    if (body.status === "DELIVERED") {
      await pool.query(
        `UPDATE isdn.orders SET status = 'DELIVERED' WHERE id = $1`,
        [orderId]
      );
    }

    // Save GPS point (if provided)
    if (typeof body.latitude === "number" && typeof body.longitude === "number") {
      await pool.query(
        `INSERT INTO isdn.delivery_tracking (order_id, latitude, longitude)
         VALUES ($1, $2, $3)
         ON CONFLICT (order_id)
         DO UPDATE SET latitude = EXCLUDED.latitude,
                       longitude = EXCLUDED.longitude,
                       created_at = now()`,
        [orderId, body.latitude, body.longitude]
      );
    }

    // Notify customer: delivery update
    const userRes = await pool.query(
      `SELECT c.user_id
       FROM isdn.orders o
       JOIN isdn.customers c ON c.id = o.customer_id
       WHERE o.id = $1`,
      [orderId]
    );

    const customerUserId = userRes.rows[0].user_id;

    await pool.query(
      `INSERT INTO isdn.notifications (user_id, title, message, event_type)
       VALUES ($1, $2, $3, 'DELIVERY_STATUS')`,
      [
        customerUserId,
        "Delivery Update",
        `Your delivery status is now: ${body.status}`,
      ]
    );

    await pool.query("COMMIT");

    res.json({
      success: true,
      data: { orderId, status: body.status },
    });
  } catch (err) {
    await pool.query("ROLLBACK").catch(() => { });
    if (err?.name === "ZodError") {
      return res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid input", details: err.errors },
      });
    }
    next(err);
  }
}

/**
 * Customer tracking view
 * GET /api/v1/deliveries/:orderId
 */
async function getTracking(req, res, next) {
  try {
    const { orderId } = req.params;

    const d = await pool.query(
      `SELECT id, status, scheduled_date, updated_at
       FROM isdn.deliveries
       WHERE order_id = $1
       ORDER BY updated_at DESC
       LIMIT 1`,
      [orderId]
    );

    if (d.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Delivery not found" },
      });
    }

    const delivery = d.rows[0];

    const gps = await pool.query(
      `SELECT latitude, longitude, recorded_at AS created_at
       FROM isdn.delivery_tracking_points
       WHERE delivery_id = $1
       ORDER BY recorded_at DESC
       LIMIT 50`,
      [delivery.id]
    );

    return res.json({
      success: true,
      data: {
        orderId,
        delivery: {
          status: delivery.status,
          scheduled_date: delivery.scheduled_date,
          updated_at: delivery.updated_at,
        },
        gpsPoints: gps.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function addGpsPoint(req, res, next) {
  try {
    const { orderId } = req.params;
    const { latitude, longitude } = req.body;

    // 1) Find delivery_id by order_id
    const d = await pool.query(
      `SELECT id
       FROM isdn.deliveries
       WHERE order_id = $1
       ORDER BY updated_at DESC
       LIMIT 1`,
      [orderId]
    );

    if (d.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Delivery not found" },
      });
    }

    const deliveryId = d.rows[0].id;

    // 2) Insert into GPS history (per delivery)
    await pool.query(
      `INSERT INTO isdn.delivery_tracking_points (delivery_id, latitude, longitude)
       VALUES ($1, $2, $3)`,
      [deliveryId, latitude, longitude]
    );

    // 3) Upsert latest tracking snapshot (per order)
    // Ensure one row per order_id
    await pool.query(
      `INSERT INTO isdn.delivery_tracking (order_id, latitude, longitude)
       VALUES ($1, $2, $3)
       ON CONFLICT (order_id)
       DO UPDATE SET latitude = EXCLUDED.latitude,
                     longitude = EXCLUDED.longitude,
                     created_at = now()`,
      [orderId, latitude, longitude]
    );

    return res.json({
      success: true,
      data: { orderId, deliveryId, latitude, longitude },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { updateDelivery, getTracking, addGpsPoint };
