const http = require('http');
const fs = require('fs');
const path = require('path');
const page = path.join(__dirname, 'public', 'index.html');

http.createServer((req, res) => {
  fs.readFile(page, (err, data) => {
    if (err) { res.writeHead(500); return res.end('index.html not found'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(process.env.PORT || 3000);
