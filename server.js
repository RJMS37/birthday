const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'visitors.db');

// Initialize SQLite database
const db = new DatabaseSync(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS visitors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    passcode TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log('Database connected: visitors.db');

// MIME types for static files
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  // 1. API: Login / Record Visitor with Password Verification
  if (req.method === 'POST' && url.pathname === '/api/login') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        const name = (data.name || '').trim();
        const email = (data.email || '').trim();
        const passcode = (data.passcode || '').trim();

        if (!name || !email) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'Name and email are required.' }));
          return;
        }

        // Accepted passwords (default: 2026, 1253, or environment variable)
        const VALID_PASSWORDS = [
          (process.env.SITE_PASSWORD || '2026').trim(),
          '1253',
          'birthday',
          'birthday2026'
        ];

        if (!passcode || !VALID_PASSWORDS.includes(passcode)) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ 
            success: false, 
            error: 'Incorrect password. Please check and try again.' 
          }));
          return;
        }

        // Insert into SQLite database upon successful verification
        const insertStmt = db.prepare(`
          INSERT INTO visitors (name, email, passcode) VALUES (?, ?, ?)
        `);
        insertStmt.run(name, email, passcode);

        console.log(`[Visitor Logged] Name: "${name}", Email: "${email}", Time: ${new Date().toISOString()}`);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: 'Logged in successfully!',
          user: { name, email }
        }));
      } catch (err) {
        console.error('API Error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Failed to record visitor.' }));
      }
    });
    return;
  }

  // 2. API: View All Logged Visitors
  if (req.method === 'GET' && url.pathname === '/api/visitors') {
    try {
      const selectStmt = db.prepare('SELECT id, name, email, passcode, created_at FROM visitors ORDER BY id DESC');
      const visitors = selectStmt.all();

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, count: visitors.length, visitors }));
    } catch (err) {
      console.error('API Error:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to fetch visitors.' }));
    }
    return;
  }

  // 3. Serve Static Files & Admin Route
  let filePath;
  if (url.pathname === '/' || url.pathname === '') {
    filePath = path.join(__dirname, 'index.html');
  } else if (url.pathname === '/admin') {
    filePath = path.join(__dirname, 'admin.html');
  } else {
    filePath = path.join(__dirname, url.pathname);
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Birthday Surprise Website running at http://localhost:${PORT}`);
  console.log(`Database: ${DB_PATH}`);
});
