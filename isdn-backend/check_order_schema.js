require("dotenv").config();
const fs = require('fs');
const pool = require('./src/db');

async function checkSchema() {
    let output = [];
    try {
        console.log("Checking schema...");
        output.push("Checking schema...");

        const checkTable = async (tableName) => { // Use async/await properly
            const query = `
                SELECT column_name, data_type, column_default, is_nullable
                FROM information_schema.columns 
                WHERE table_schema = 'isdn' AND table_name = '${tableName}'
            `;
            const res = await pool.query(query);
            const cols = res.rows.map(r => `${r.column_name} (${r.data_type}) [${r.is_nullable} | def: ${r.column_default}]`);
            output.push(`Columns in isdn.${tableName}: ${JSON.stringify(cols)}`);
        };

        await checkTable('orders');
        await checkTable('order_items');
        await checkTable('products');
        await checkTable('deliveries');

        fs.writeFileSync('schema_output_orders.txt', output.join('\n'));
        console.log("Schema checked and saved to schema_output_orders.txt", output);

    } catch (e) {
        console.error(e);
        fs.writeFileSync('schema_output_orders.txt', `Error: ${e.message}\n${e.stack}`);
    } finally {
        await pool.end(); // Wait for pool to end
    }
}

checkSchema();
