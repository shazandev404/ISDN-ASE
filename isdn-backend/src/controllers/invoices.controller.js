const { z } = require("zod");
const pool = require("../db");

const paySchema = z.object({
  method: z.enum(["MOCK_CARD", "MOCK_BANK"]).default("MOCK_CARD"),
  amount: z.number().positive().optional(), // optional: if not given, use invoice total
  transactionRef: z.string().min(3).optional(),  // mock gateway ref
});

async function payInvoice(req, res, next) {
  const { invoiceNo } = req.params;

  try {
    const body = paySchema.parse(req.body);

    await pool.query("BEGIN");

    // Lock invoice row
    const invRes = await pool.query(
      `SELECT id, invoice_no, total_amount, status, paid_at
       FROM isdn.invoices
       WHERE invoice_no = $1
       FOR UPDATE`,
      [invoiceNo]
    );

    if (invRes.rowCount === 0) {
      await pool.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Invoice not found" },
      });
    }

    const invoice = invRes.rows[0];

    if (invoice.status === "PAID") {
      await pool.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        error: { code: "ALREADY_PAID", message: "Invoice already paid" },
      });
    }

    const payAmount = body.amount ?? Number(invoice.total_amount);

    // Optional: ensure amount matches invoice total (strict)
    if (payAmount !== Number(invoice.total_amount)) {
      await pool.query("ROLLBACK");
      return res.status(400).json({
        success: false,
        error: { code: "AMOUNT_MISMATCH", message: "Payment amount must equal invoice total" },
      });
    }

    // Insert payment record (aligned to your table columns)
    await pool.query(
      `INSERT INTO isdn.payments
       (invoice_id, method, status, amount, transaction_ref, initiated_at, completed_at)
       VALUES ($1, $2, 'SUCCESS', $3, $4, now(), now())`,
      [invoice.id, body.method, payAmount, body.transactionRef || `MOCK-${Date.now()}`]
    );

    // Update invoice
    await pool.query(
      `UPDATE isdn.invoices
       SET status = 'PAID', paid_at = now()
       WHERE id = $1`,
      [invoice.id]
    );

    await pool.query("COMMIT");

    return res.json({
      success: true,
      data: { invoiceNo: invoice.invoice_no, status: "PAID", paidAt: new Date().toISOString() },
    });
  } catch (err) {
    await pool.query("ROLLBACK").catch(() => {});
    if (err?.name === "ZodError") {
      return res.status(400).json({
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid input", details: err.errors },
      });
    }
    next(err);
  }
}

module.exports = { payInvoice };
