// Runs the built _site/server.js through neon-loader.mjs with a stand-in for Neon's WebSocket bridge, and checks the room works.
// `node test.js serve` keeps it running on port 4000.
const http = require('http'), fs = require('fs'), assert = require('assert'), { WebSocketServer, WebSocket } = require('ws');
process.env.ADMIN_KEY = 'k'; process.env.MAX_PEERS = process.argv[2] ? '12' : '2'; process.env.OPEN_FROM = '2020-01-01'; process.env.OPEN_TO = new Date(Date.now() + (process.argv[2] ? 3600e3 : 4000)).toISOString();
const realFetch = fetch; globalThis.fetch = (u, o) => String(u).endsWith('/fable-soccer/server.js') ? Promise.resolve(new Response(fs.readFileSync('_site/server.js'))) : realFetch(u, o);
const wss = new WebSocketServer({ noServer: true }); let raw;
globalThis[Symbol.for('neon.websocket.bridge')] = { upgrade() {
  const [req, sock, head] = raw, s = { readyState: 0, bufferedAmount: 0 };
  return { socket: s, response: { go: () => wss.handleUpgrade(req, sock, head, w => { s.readyState = 1; s.send = d => w.send(d); s.close = c => { if (c !== undefined && c !== 1000 && !(c >= 3000)) throw new Error('invalid close code ' + c); w.close(); }; // like a standard WebSocket
    w.on('message', (d, bin) => s.onmessage({ data: bin ? d.buffer : d.toString() })); w.on('close', () => { s.readyState = 3; s.onclose(); }); s.onopen(); }) } };
} };
(async () => {
  const app = (await import('./neon-loader.mjs')).default, server = http.createServer();
  server.on('upgrade', async (req, sock, head) => { await app.fetch(new Request('http://x/')); // load first: raw is shared
    raw = [req, sock, head]; (await app.fetch({ url: 'http://x' + req.url, headers: new Map([['upgrade', 'websocket']]) })).go(); });
  await new Promise(r => server.listen(process.argv[2] ? 4000 : 0, r));
  if (process.argv[2]) return console.log('room server on 4000');
  const join = () => new Promise(ok => { const w = new WebSocket('ws://127.0.0.1:' + server.address().port + '/ws'), got = []; w.on('message', d => { got.push(JSON.parse(d)); if (got.length === 1) ok({ w, got, id: got[0].id, tx: m => w.send(JSON.stringify(m)) }); }); });
  const wait = async f => { for (let i = 0; i < 100; i++) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 20)); } assert.fail('timeout: ' + f); };
  assert.equal((await app.fetch(new Request('http://x/'))).status, 302);
  const a = await join(), b = await join();
  a.tx({ t: 'p', v: { nick: 'A' } }); await wait(() => b.got.find(m => m.t === 'p' && m.id === a.id && m.v.nick === 'A'));
  b.tx({ t: 'p', v: { hp: a.id } }); await wait(() => a.got.find(m => m.id === b.id && m.v && m.v.hp === a.id));
  a.tx({ t: 'p', v: { s: { x: 1 } } }); await wait(() => b.got.find(m => m.v && m.v.s)); // match snapshot reaches the guest
  b.tx({ t: 'e', n: 1, topic: 'start' }); await wait(() => b.got.find(m => m.t === 'r' && !m.ok)); // not admin
  a.tx({ t: 'auth', key: 'k' }); await wait(() => a.got.find(m => m.t === 'auth' && m.ok));
  a.tx({ t: 'e', n: 2, topic: 'start' }); await wait(() => b.got.find(m => m.t === 'e' && m.topic === 'start'));
  await new Promise(r => new WebSocket(a.w.url).on('close', r)); // full: only the newcomer is dropped
  b.tx({ t: 'p', v: { still: 1 } }); await wait(() => a.got.find(m => m.v && m.v.still));
  b.w.close(); await wait(() => a.got.find(m => m.t === 'x' && m.id === b.id));
  await new Promise(r => a.w.on('close', r)); // closing time ends open connections
  assert.equal((await app.fetch({ url: 'http://x/ws', headers: new Map([['upgrade', 'websocket']]) })).status, 403); // and refuses new ones
  console.log('ok'); process.exit();
})();
