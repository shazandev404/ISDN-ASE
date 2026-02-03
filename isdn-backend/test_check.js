const http = require('http');

const req = http.request({
    hostname: 'localhost',
    port: 4000,
    path: '/api/v1/health',
    method: 'GET',
}, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    res.on('data', (d) => {
        process.stdout.write(d);
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.end();
