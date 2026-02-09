const http = require('http');

function makeRequest(path, token) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 4000,
            path: path,
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                resolve({ statusCode: res.statusCode, data: data });
            });
        });

        req.on('error', (e) => {
            reject(e);
        });

        req.end();
    });
}

async function test() {
    const orderId = '06be6fd0-62ed-4848-8180-c287e979c1a4';
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJkOGI0Y2YyOS0zNjYwLTRlMjUtOGViNS03ZGZhYWMwODcwMzciLCJyb2xlIjoiQ1VTVE9NRVIiLCJyZGNJZCI6bnVsbCwiaWF0IjoxNzcwNDcwOTA3LCJleHAiOjE3NzA1NTczMDd9.HO5JoMtcP__hQj79AW75VoIV_mBBdqBcMKgNhY_blug';

    console.log("--- Testing Incorrect ---");
    try {
        const res1 = await makeRequest(`/api/v1/orders/${orderId}/tracking`, token);
        console.log(`Path: /api/v1/orders/${orderId}/tracking`);
        console.log(`Status: ${res1.statusCode}`);
        console.log(`Response: ${res1.data}`);
    } catch (e) { console.error(e.message); }

    console.log("\n--- Testing Correct ---");
    try {
        const res2 = await makeRequest(`/api/v1/deliveries/${orderId}`, token);
        console.log(`Path: /api/v1/deliveries/${orderId}`);
        console.log(`Status: ${res2.statusCode}`);
        console.log(`Response: ${res2.data.substring(0, 100)}...`);
    } catch (e) { console.error(e.message); }
}

test();
