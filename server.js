require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');

let PORT = process.env.PORT || 3000;

// API Route Handlers
const configHandler = require('./api/config');
const createOrderHandler = require('./api/create-order');
const notifyStatusHandler = require('./api/notify-status');
const sendWhatsappHandler = require('./api/send-whatsapp');
const verifyPinHandler = require('./api/verify-pin');
const webhookHandler = require('./api/webhook');
const iikoSyncHandler = require('./api/iiko-sync');
const menuHandler = require('./api/menu');

// MIME types for static files
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml'
};

function startServer(portToUse) {
  const server = http.createServer((req, res) => {
    res.status = function(statusCode) {
      res.statusCode = statusCode;
      return res;
    };
    res.json = function(obj) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(obj));
    };
    res.send = function(content) {
      if (typeof content === 'object') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(content));
      } else {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(content);
      }
    };

    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;
    req.query = Object.fromEntries(parsedUrl.searchParams.entries());

    let bodyData = '';
    req.on('data', chunk => { bodyData += chunk; });
    req.on('end', async () => {
      if (bodyData) {
        try {
          req.body = JSON.parse(bodyData);
        } catch (e) {
          req.body = {};
        }
      }

      // 1. API Route Routing
      if (pathname === '/api/config') return configHandler(req, res);
      if (pathname === '/api/create-order') return createOrderHandler(req, res);
      if (pathname === '/api/notify-status') return notifyStatusHandler(req, res);
      if (pathname === '/api/send-whatsapp') return sendWhatsappHandler(req, res);
      if (pathname === '/api/verify-pin') return verifyPinHandler(req, res);
      if (pathname === '/api/webhook') return webhookHandler(req, res);
      if (pathname === '/api/iiko-sync') return iikoSyncHandler(req, res);
      if (pathname === '/api/menu') return menuHandler(req, res);

      // 2. Rewrite rules mirroring Vercel routes
      let relPath = pathname;
      if (relPath === '/' || relPath === '/crm' || relPath === '/crm/' || relPath === '/pos') {
        relPath = '/index.html';
      } else if (relPath.startsWith('/crm/')) {
        relPath = relPath.slice('/crm'.length);
      } else if (relPath === '/admin' || relPath === '/admin/') {
        relPath = '/public/admin/index.html';
      } else if (relPath === '/order' || relPath === '/menu') {
        relPath = '/order.html';
      } else if (relPath.startsWith('/menu2026/') || relPath.startsWith('/order/')) {
        relPath = '/public' + relPath;
      }

      const filePath = path.join(__dirname, relPath);
      if (!filePath.startsWith(__dirname)) {
        res.statusCode = 403;
        return res.end('Forbidden');
      }

      fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.end('<h1>404 Not Found</h1>');
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.setHeader('Content-Type', contentType);
        fs.createReadStream(filePath).pipe(res);
      });
    });
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' || err.code === 'EPERM') {
      console.log(`[Warning] Порт ${portToUse} недоступен (${err.code}), пробуем порт ${portToUse + 1}...`);
      startServer(portToUse + 1);
    } else {
      console.error('Server error:', err);
    }
  });

  server.listen(portToUse, '127.0.0.1', () => {
    console.log('\n==================================================');
    console.log('SUSHI CITY CRM сервер запущен локально:');
    console.log(`Витрина заказа:             http://localhost:${portToUse}/order`);
    console.log(`Планшет кассира:            http://localhost:${portToUse}/crm/`);
    console.log('==================================================\n');
  });
}

if (require.main === module) {
  startServer(PORT);
}
