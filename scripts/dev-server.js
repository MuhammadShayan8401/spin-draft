'use strict';
/* Local server for development and browser tests: the static game plus the real API with an in-memory store.
   node scripts/dev-server.js [port] */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { handle, handleAccount } = require('../lib/api');
const { RoomManager } = require('../lib/rooms');
const { AccountManager } = require('../lib/accounts');
const { MemoryStore } = require('../lib/store');
const { getAll } = require('../lib/teams');

const PUB = path.join(__dirname, '..', 'public');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json' };
const store = new MemoryStore(), rooms = new RoomManager(getAll, store), accounts = new AccountManager(store, rooms);

const readBody = (req) => new Promise((resolve) => {
  let s = '';
  req.on('data', (d) => { s = (s + d).slice(0, 20000); });
  req.on('end', () => { try { resolve(JSON.parse(s)); } catch (e) { resolve({}); } });
});

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost'), parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'api') {
    const body = req.method === 'POST' ? await readBody(req) : null;
    const [status, payload] = parts[1] === 'rooms'
      ? await handle(rooms, req.method, parts.slice(2), Object.fromEntries(url.searchParams), body, req.headers)
      : await handleAccount(accounts, req.method, parts.slice(2), body, req.headers);
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(payload));
  }
  const file = path.join(PUB, path.normalize(url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
  if (!file.startsWith(PUB + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(Number(process.argv[2] || 3000), () => console.log(`http://localhost:${process.argv[2] || 3000}`));
