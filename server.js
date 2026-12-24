// Static file server + one shared classroom room over WebSocket.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const { WebSocketServer } = require('ws');
const PUB = path.join(__dirname, 'public'), ADMIN_KEY = process.env.ADMIN_KEY || '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon' };
const FAST = ['s', 'in']; // high-rate presence keys, sent only to the peers that use them
const MAX_PEERS = +process.env.MAX_PEERS || 200, MAX_PRESENCE = 6000;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/healthz') return res.end('ok');
  if (p === '/' || p === '/admin') p = '/index.html';
  const file = path.join(PUB, path.normalize(p));
  if (!file.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, data) => {
    if (e) { res.writeHead(404); return res.end('not found'); }
    // ETag lets a repeat visit answer 304 with no body; text is gzipped. Both cut outbound bandwidth.
    const etag = '"' + crypto.createHash('sha1').update(data).digest('base64') + '"', ext = path.extname(file);
    const head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: etag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
    if (ext !== '.webp' && ext !== '.png' && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { head['Content-Encoding'] = 'gzip'; data = zlib.gzipSync(data); }
    res.writeHead(200, head); res.end(data);
  });
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16384 });
const peers = new Map(); // id -> {ws, presence, admin, tries}
const send = (ws, m) => { if (ws.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const all = m => { const s = JSON.stringify(m); for (const p of peers.values()) send(p.ws, s); };
const slow = pr => { const o = {}; for (const k in pr) if (!FAST.includes(k)) o[k] = pr[k]; return o; };
const keyOk = k => { const a = Buffer.from(String(k)), b = Buffer.from(ADMIN_KEY); return !!ADMIN_KEY && a.length === b.length && crypto.timingSafeEqual(a, b); };

wss.on('connection', ws => {
  if (peers.size >= MAX_PEERS) return ws.close(1013, 'full');
  const id = crypto.randomBytes(6).toString('hex'), me = { ws, presence: {}, admin: false, tries: 0 };
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  send(ws, { t: 'init', id, peers: [...peers].map(([k, p]) => [k, slow(p.presence)]) });
  peers.set(id, me); all({ t: 'p', id, v: {} });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'auth') { me.admin = ++me.tries <= 5 && keyOk(m.key); send(ws, { t: 'auth', ok: me.admin }); }
    else if (m.t === 'e') { // topics are admin-only
      if (!me.admin) return send(ws, { t: 'r', n: m.n, ok: false });
      all({ t: 'e', id, topic: String(m.topic).slice(0, 20), data: m.data }); send(ws, { t: 'r', n: m.n, ok: true });
    } else if (m.t === 'p' && m.v && typeof m.v === 'object' && !Array.isArray(m.v)) {
      const next = { ...me.presence }, slowPatch = {}, fastPatch = {}; let nSlow = 0, nFast = 0;
      for (const k in m.v) { const v = m.v[k]; if (v === null) delete next[k]; else next[k] = v;
        if (v !== null && FAST.includes(k)) { fastPatch[k] = v; nFast++; } else { slowPatch[k] = v; nSlow++; } }
      if (JSON.stringify(next).length > MAX_PRESENCE) return;
      me.presence = next;
      if (nSlow) all({ t: 'p', id, v: slowPatch });
      if (nFast) { const s = JSON.stringify({ t: 'p', id, v: fastPatch });
        // receivers: my guests, my host, whoever watches me, and whoever watches one of my guests
        for (const [rid, r] of peers) { if (rid === id) continue; const rp = r.presence, w = peers.get(rp.watch);
          if ((rp.hp === id || next.hp === rid || rp.watch === id || (w && w.presence.hp === id)) && r.ws.bufferedAmount < 262144) send(r.ws, s); } }
    }
  });
  ws.on('close', () => { peers.delete(id); all({ t: 'x', id }); });
  ws.on('error', () => {});
});
setInterval(() => { for (const p of peers.values()) { if (!p.ws.alive) p.ws.terminate(); else { p.ws.alive = false; p.ws.ping(); } } }, 30000);

module.exports = wss;
if (require.main === module) server.listen(process.env.PORT || 3000, () => console.log('listening', server.address().port, ADMIN_KEY ? '' : '(ADMIN_KEY is not set: admin page is disabled)'));
