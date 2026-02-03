const pool = require("../db");

async function listMyNotifications(req, res, next) {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `SELECT id, title, message, event_type, is_read, created_at
       FROM isdn.notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
            [userId]
        );

        res.json({ success: true, data: result.rows });
    } catch (err) {
        next(err);
    }
}

async function markAsRead(req, res, next) {
    try {
        const userId = req.user.userId;
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE isdn.notifications
       SET is_read = true
       WHERE id = $1 AND user_id = $2
       RETURNING id, is_read`,
            [id, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                error: { code: "NOT_FOUND", message: "Notification not found" },
            });
        }

        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        next(err);
    }
}

module.exports = { listMyNotifications, markAsRead };
