require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function check() {
    try {
        console.log("Checking tables...");
        const res = await pool.query("SELECT tablename FROM pg_tables WHERE schemaname='isdn'");
        console.log("Tables:", JSON.stringify(res.rows));

        console.log("Checking products...");
        const res2 = await pool.query("SELECT id, name, status FROM isdn.products");
        console.log("Products:", JSON.stringify(res2.rows, null, 2));

    } catch (e) {
        console.error("ERROR:", e);
    } finally {
        pool.end();
    }
}
check();
