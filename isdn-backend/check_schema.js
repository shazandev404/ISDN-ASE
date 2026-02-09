const termPromise = import('terminal-kit').then(({ terminal }) => terminal);
const pool = require('./src/db');

async function checkSchema() {
    try {
        console.log("Checking isdn.users columns...");
        const res = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_schema = 'isdn' AND table_name = 'users'
        `);
        console.log("Columns in isdn.users:", res.rows.map(r => r.column_name));

        console.log("Checking isdn.staff columns...");
        const res2 = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_schema = 'isdn' AND table_name = 'staff'
        `);
        console.log("Columns in isdn.staff:", res2.rows.map(r => r.column_name));

    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}

checkSchema();
