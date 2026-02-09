const pool = require('./src/db');
require('dotenv').config();

async function check() {
    try {
        const ids = ['7d4b15e2-96b9-40f7-948e-c3cff7d683dd', 'b795fe2e-7e30-4562-a4ff-3306c0e00f75'];
        const res = await pool.query(`SELECT id, name, status FROM isdn.products WHERE id = ANY($1::uuid[])`, [ids]);
        console.log("Check Output:", JSON.stringify(res.rows, null, 2));
    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}
check();
