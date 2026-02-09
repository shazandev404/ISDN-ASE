
const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config({ path: './.env' });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

const fs = require('fs');

async function createStockTransfersTable() {
    let log = "";
    try {
        log += 'Dropping existing stock_transfers table...\n';
        console.log('Dropping existing stock_transfers table...');
        await pool.query('DROP TABLE IF EXISTS isdn.stock_transfers CASCADE');

        log += 'Creating stock_transfers table...\n';
        console.log('Creating stock_transfers table...');

        await pool.query(`
      CREATE TABLE isdn.stock_transfers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id UUID NOT NULL REFERENCES isdn.products(id),
        from_rdc_id UUID NOT NULL REFERENCES isdn.rdcs(id),
        to_rdc_id UUID NOT NULL REFERENCES isdn.rdcs(id),
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'DISPATCHED', 'RECEIVED')),
        requested_by UUID REFERENCES isdn.users(id),
        approved_by UUID REFERENCES isdn.users(id),
        requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        approved_at TIMESTAMP WITH TIME ZONE,
        dispatched_at TIMESTAMP WITH TIME ZONE,
        received_at TIMESTAMP WITH TIME ZONE,
        notes TEXT
      );
    `);

        log += 'Stock transfers table created successfully.\n';
        console.log('Stock transfers table created successfully.');
        fs.writeFileSync('create_log.txt', log);
    } catch (err) {
        log += 'Error creating table: ' + err.stack + '\n';
        console.error('Error creating table:', err);
        fs.writeFileSync('create_log.txt', log);
    } finally {
        await pool.end();
    }
}

createStockTransfersTable();
