require('dotenv').config();
const fs = require('fs');
const pool = require('./src/db');

async function checkSchema() {
    let output = "";
    try {
        output += "Checking isdn.users columns...\n";
        const res = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_schema = 'isdn' AND table_name = 'users'
        `);
        output += "Columns in isdn.users: " + JSON.stringify(res.rows.map(r => r.column_name)) + "\n";

        output += "Checking isdn.staff columns...\n";
        const res2 = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_schema = 'isdn' AND table_name = 'staff'
        `);
        output += "Columns in isdn.staff: " + JSON.stringify(res2.rows.map(r => r.column_name)) + "\n";

    } catch (e) {
        output += "Error: " + e.toString() + "\n";
    } finally {
        pool.end();
        fs.writeFileSync('schema_output.txt', output);
    }
}

checkSchema();
