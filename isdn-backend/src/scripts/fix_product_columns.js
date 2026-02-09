const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

(async () => {
    try {
        console.log('Fixing products table structure...');

        // Add image_url if not exists
        await pool.query(`
            ALTER TABLE isdn.products 
            ADD COLUMN IF NOT EXISTS image_url TEXT;
        `);
        console.log('Checked/Added image_url.');

        // Add image_alt if not exists
        await pool.query(`
            ALTER TABLE isdn.products 
            ADD COLUMN IF NOT EXISTS image_alt TEXT;
        `);
        console.log('Checked/Added image_alt.');

    } catch (err) {
        console.error('Error modifying table:', err);
    } finally {
        await pool.end();
    }
})();
