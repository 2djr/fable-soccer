// Classroom room over this server's WebSocket, shaped like the room API the game already uses.
(() => {
  if (window.claude) return;
  const isAdminPage = /\/admin\/?$/.test(location.pathname);
  // the page is on GitHub Pages and the room server on Neon (neon.js); anywhere else, the server that sent the page is the room server
  const SERVER = location.hostname === '2djr.github.io' ? 'wss://br-frosty-cherry-biloodwv-soccer.compute.c-5.ap-southeast-1.aws.neon.tech' : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  const peers = {}, subs = {}, peerSubs = [], waiting = {};
  let ws = null, me = null, fails = 0, mine = {}, seq = 0, key = null, authDone, deadCb = [];
  const authed = new Promise(r => { authDone = r; });
  const snapshot = () => Object.keys(peers).map(k => ({ peer: k, presence: peers[k], sameTab: k === me }));
  const fire = () => { const p = snapshot(); peerSubs.forEach(f => f({ peers: p })); };
  const tx = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  const merge = (o, v) => { for (const k in v) { if (v[k] === null) delete o[k]; else o[k] = v[k]; } };
  function connect() {
    ws = new WebSocket(SERVER + '/ws');
    ws.onmessage = e => { const m = JSON.parse(e.data);
      if (m.t === 'init') { fails = 0; for (const k in peers) delete peers[k]; me = m.id; for (const [k, v] of m.peers) peers[k] = v; peers[me] = mine;
        if (Object.keys(mine).length) tx({ t: 'p', v: mine });
        if (isAdminPage) { if (key === null) key = prompt('관리자 비밀번호를 입력하세요') || ''; tx({ t: 'auth', key }); } else authDone(false);
        fire(); }
      else if (m.t === 'p') { if (m.id !== me) { merge(peers[m.id] = peers[m.id] || {}, m.v); fire(); } }
      else if (m.t === 'ping') tx({ t: 'pong' });
      else if (m.t === 'x') { delete peers[m.id]; fire(); }
      else if (m.t === 'e') (subs[m.topic] || []).forEach(f => f({ topic: m.topic, data: m.data, peer: m.id, sameTab: m.id === me }));
      else if (m.t === 'auth') { if (!m.ok) key = null; authDone(m.ok); }
      else if (m.t === 'r' && waiting[m.n]) { waiting[m.n][m.ok ? 0 : 1]({ code: 'not_permitted' }); delete waiting[m.n]; } };
    ws.onclose = () => { deadCb.forEach(f => f()); if (!asleep) setTimeout(connect, Math.min(2000 * 2 ** fails++, 60000)); }; // slower each time: the server may be full or closed for the day
  }
  // a tab left in the background for 5 minutes drops its connection so the free server can go to sleep
  let asleep = false, napT = 0;
  document.addEventListener('visibilitychange', () => { clearTimeout(napT);
    if (document.hidden) napT = setTimeout(() => { asleep = true; if (ws) ws.close(); }, 300000);
    else if (asleep) { asleep = false; connect(); } });
  const room = {
    // send only the keys that changed: the game re-sends its whole status every second
    presence: p => { const d = {}; let n = 0; for (const k in p) if (JSON.stringify(p[k]) !== JSON.stringify(k in mine ? mine[k] : null)) { d[k] = p[k]; n++; }
      if (n) { merge(mine, d); if (me) peers[me] = mine; tx({ t: 'p', v: d }); fire(); } return Promise.resolve(); },
    emit: (topic, data) => new Promise((ok, no) => { if (!ws || ws.readyState !== 1) return no({ code: 'offline' }); waiting[++seq] = [ok, no]; tx({ t: 'e', n: seq, topic, data }); }),
    on: (t, f, dead) => { (subs[t] = subs[t] || []).push(f); if (dead) deadCb.push(dead); },
    peers: snapshot, onPeers: f => { peerSubs.push(f); setTimeout(fire, 0); }
  };
  const ready = new Promise(r => { connect(); const t = setInterval(() => { if (me) { clearInterval(t); r(room); } }, 50); setTimeout(() => { clearInterval(t); r(me ? room : null); }, 8000); });
  window.claude = { use: n => n === 'room' ? ready : Promise.resolve(n === 'user' ? { canEdit: () => authed } : null) };
})();
