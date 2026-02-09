require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function fixConstraint() {
    try {
        console.log("Adding UNIQUE constraint to delivery_tracking(order_id)...");
        try {
            await pool.query('ALTER TABLE isdn.delivery_tracking DROP CONSTRAINT IF EXISTS delivery_tracking_order_id_key');
        } catch (e) { }

        await pool.query(`
            ALTER TABLE isdn.delivery_tracking 
            ADD CONSTRAINT delivery_tracking_order_id_key UNIQUE (order_id);
        `);
        console.log("Constraint added successfully.");

    } catch (e) {
        console.error("Error adding constraint:", e.message);
    } finally {
        pool.end();
    }
}

fixConstraint();
