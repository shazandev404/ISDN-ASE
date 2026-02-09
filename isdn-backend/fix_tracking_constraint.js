require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function addConstraint() {
    try {
        console.log("Checking if constraint exists...");
        const res = await pool.query(`
            SELECT count(*) 
            FROM pg_constraint 
            WHERE conname = 'delivery_tracking_order_id_key';
        `);

        if (parseInt(res.rows[0].count) > 0) {
            console.log("Constraint already exists.");
        } else {
            console.log("Adding UNIQUE constraint to delivery_tracking(order_id)...");
            await pool.query(`
                ALTER TABLE isdn.delivery_tracking 
                ADD CONSTRAINT delivery_tracking_order_id_key UNIQUE (order_id);
            `);
            console.log("Constraint added successfully.");
        }

    } catch (e) {
        console.error("Error adding constraint:", e);
    } finally {
        pool.end();
    }
}

addConstraint();
