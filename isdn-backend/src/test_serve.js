const express = require('express');
const path = require('path');
const http = require('http');
const fs = require('fs');

const app = express();
const uploadsPath = path.join(__dirname, '../uploads');
console.log('Serving uploads from:', uploadsPath);

if (fs.existsSync(uploadsPath)) {
    console.log('Directory exists.');
    const files = fs.readdirSync(path.join(uploadsPath, 'products'));
    console.log('Files in uploads/products:', files);
} else {
    console.log('Directory DOES NOT exist.');
}

app.use('/uploads', express.static(uploadsPath));

const server = app.listen(4001, () => {
    console.log('Test server running on 4001');

    http.get('http://localhost:4001/uploads/products/prod-1770446816749-227704454.png', (res) => {
        console.log('Request status:', res.statusCode);
        server.close();
    }).on('error', (e) => {
        console.error('Request error:', e);
        server.close();
    });
});
