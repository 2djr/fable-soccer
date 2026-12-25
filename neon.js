// Room server on Neon Functions: hands each Neon socket to the same room code as server.js. The page itself is on GitHub Pages.
const { upgradeWebSocket } = require('@neon/functions'), { EventEmitter } = require('events'), wss = require('./server');
const PAGE = 'https://2djr.github.io/fable-soccer/';
// the room is open only between these times (config variables of the function); without them it stays closed
const FROM = Date.parse(process.env.OPEN_FROM), TO = Date.parse(process.env.OPEN_TO);

module.exports = async req => {
  if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return Response.redirect(PAGE, 302);
  if (!(Date.now() >= FROM && Date.now() < TO)) return new Response('closed', { status: 403 });
  const { socket, response } = upgradeWebSocket(req);
  // the parts of a `ws` socket that server.js uses; a Neon socket has no ping frame, so ping is a message room.js answers
  const ws = Object.assign(new EventEmitter(), { send: s => socket.send(s), close: () => socket.close(), /* a standard WebSocket throws on code 1013, which would stop the server for everyone */ terminate: () => { socket.close(); ws.emit('close'); }, ping: () => { if (socket.readyState === 1) socket.send('{"t":"ping"}'); } });
  Object.defineProperties(ws, { readyState: { get: () => socket.readyState }, bufferedAmount: { get: () => socket.bufferedAmount } });
  const bye = setTimeout(() => socket.close(), Math.min(TO - Date.now(), 2 ** 31 - 1));
  socket.onopen = () => wss.emit('connection', ws);
  socket.onmessage = e => { ws.emit('pong'); if (typeof e.data === 'string' && e.data.length <= wss.options.maxPayload) ws.emit('message', e.data); };
  socket.onclose = () => { clearTimeout(bye); ws.emit('close'); }; socket.onerror = () => ws.emit('close');
  return response;
};
