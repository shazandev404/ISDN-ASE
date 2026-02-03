const app = require('./app');
const pool = require('./db');

const port = process.env.PORT || 4000;

app.listen(port, async () => {
    console.log(`API running on http://localhost:${port}`);
    try {
        const result = await pool.query('SELECT now() as now');
        console.log('DB connected:', result.rows[0].now);
    } catch (err) {
        console.error('DB connection failed:', err);
    }
});
