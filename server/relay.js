// Máy chủ relay cho "Chơi với bạn" — chạy được với mọi mạng (wifi, 4G/5G, khác nhà),
// mọi thiết bị (web điện thoại, máy tính, bản .exe). Không cần cài thêm thư viện nào.
//
//   node server/relay.js            (mặc định cổng 3000, hoặc đặt biến PORT)
//
// Máy chủ này cũng phục vụ luôn giao diện web (index.html, css, js...) nên chỉ cần
// đưa thư mục này lên một nơi chạy Node (Render, Railway, Fly.io, VPS...) là có cả web lẫn relay.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, '..');
const MAX_ROOMS = 2000;
const MAX_BODY = 4096;
const HEARTBEAT_MS = 15000;

// rooms: code -> { host: res|null, guest: res|null, created: ms }
const rooms = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.ico': 'image/x-icon', '.json': 'application/json'
};
// Chỉ phục vụ các thư mục/tệp cần cho web (không lộ server/, package.json...)
const STATIC_OK = /^\/(index\.html|css\/|js\/|lib\/|icon\/|sound\/|logo\.png$)/;

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
function json(res, status, obj) {
  cors(res);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}
function sseSend(res, str) {
  try { res.write('data: ' + str.replace(/\r?\n/g, ' ') + '\n\n'); } catch (e) {}
}
function other(room, role) { return role === 'host' ? room.guest : room.host; }

function handleEvents(req, res, code, role) {
  let room = rooms.get(code);
  if (role === 'host') {
    if (room && room.host) return json(res, 409, { error: 'taken' });
    if (!room) {
      if (rooms.size >= MAX_ROOMS) return json(res, 503, { error: 'full' });
      room = { host: null, guest: null, created: Date.now() };
      rooms.set(code, room);
    }
  } else {
    if (!room || !room.host) return json(res, 404, { error: 'no-room' });
    if (room.guest) return json(res, 409, { error: 'full' });
  }

  cors(res);
  res.writeHead(200, {
    'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive', 'X-Accel-Buffering': 'no'
  });
  res.write(': ok\n\n');
  room[role] = res;

  const hb = setInterval(() => { try { res.write(': hb\n\n'); } catch (e) {} }, HEARTBEAT_MS);

  if (role === 'guest') {
    sseSend(res, JSON.stringify({ type: '__peer', state: 'joined' }));
    sseSend(room.host, JSON.stringify({ type: '__peer', state: 'joined' }));
  }

  req.on('close', () => {
    clearInterval(hb);
    if (room[role] !== res) return;
    room[role] = null;
    const o = other(room, role);
    if (o) sseSend(o, JSON.stringify({ type: '__peer', state: 'left' }));
    if (role === 'host') {
      // chủ phòng rời -> đóng luôn phòng
      if (room.guest) { try { room.guest.end(); } catch (e) {} room.guest = null; }
      rooms.delete(code);
    } else if (!room.host) {
      rooms.delete(code);
    }
  });
}

function handleSend(req, res, code, role) {
  const room = rooms.get(code);
  if (!room || room[role] == null) return json(res, 404, { error: 'no-room' });
  let body = '';
  let tooBig = false;
  req.on('data', (c) => {
    body += c;
    if (body.length > MAX_BODY) { tooBig = true; req.destroy(); }
  });
  req.on('end', () => {
    if (tooBig) return;
    const o = other(room, role);
    if (!o) return json(res, 409, { error: 'no-peer' });
    sseSend(o, body);
    json(res, 200, { ok: true });
  });
}

function serveStatic(req, res, pathname) {
  if (pathname === '/') pathname = '/index.html';
  if (!STATIC_OK.test(pathname)) { res.writeHead(404); return res.end('Not found'); }
  const file = path.normalize(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;

  if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); return res.end(); }
  if (p === '/health') return json(res, 200, { ok: true, relay: true, rooms: rooms.size });

  const m = p.match(/^\/r\/(\d{6})\/(events|send|exists)$/);
  if (m) {
    const code = m[1], action = m[2];
    const role = url.searchParams.get('role') === 'host' ? 'host' : 'guest';
    if (action === 'exists') {
      const r = rooms.get(code);
      return json(res, 200, { exists: !!(r && r.host), full: !!(r && r.guest) });
    }
    if (action === 'events' && req.method === 'GET') return handleEvents(req, res, code, role);
    if (action === 'send' && req.method === 'POST') return handleSend(req, res, code, role);
    return json(res, 405, { error: 'method' });
  }

  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, p);
  res.writeHead(404); res.end();
});

if (require.main === module) {
  server.listen(PORT, () => console.log('Relay + web đang chạy tại cổng ' + PORT));
}
module.exports = server;
