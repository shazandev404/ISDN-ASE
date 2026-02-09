const pool = require('./src/db');

async function fixConstraint() {
    try {
        console.log("Adding UNIQUE constraint to delivery_tracking(order_id)...");
        // We need to clear duplicates first if any, or just truncate for dev
        // Assuming dev env, let's just add the constraint. If it fails due to dups, we'll see.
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
