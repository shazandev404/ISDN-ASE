require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function checkSchema() {
    try {
        const res = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_schema = 'isdn' AND table_name = 'delivery_tracking';
        `);
        console.log("Columns:", res.rows);

        const constraints = await pool.query(`
            SELECT conname, contype, pg_get_constraintdef(oid) 
            FROM pg_constraint 
            WHERE conrelid = 'isdn.delivery_tracking'::regclass;
        `);
        console.log("Constraints:", constraints.rows);

        const indexes = await pool.query(`
            SELECT indexname, indexdef 
            FROM pg_indexes 
            WHERE schemaname = 'isdn' AND tablename = 'delivery_tracking';
        `);
        console.log("Indexes:", indexes.rows);

    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}

checkSchema();
