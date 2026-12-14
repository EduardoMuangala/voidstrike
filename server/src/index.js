import { WebSocketServer } from 'ws';
import { createServer } from 'http';

const PORT = process.env.PORT || 8080;

// roomId -> Map<peerId, ws>
const rooms = new Map();

const httpServer = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('voidstrike relay server\n');
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const roomId = url.searchParams.get('room');
  const peerId = url.searchParams.get('peer');
  if (!roomId || !peerId) {
    ws.close(1008, 'missing room/peer');
    return;
  }

  let room = rooms.get(roomId);
  if (!room) {
    room = new Map();
    rooms.set(roomId, room);
  }
  room.get(peerId)?.close(1000, 'replaced');
  room.set(peerId, ws);

  console.log(`[+] ${peerId} joined room ${roomId} (${room.size} now)`);

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    const { to, data } = msg;
    const envelope = JSON.stringify({ from: peerId, data });
    if (to) {
      room.get(to)?.send(envelope);
    } else {
      for (const [id, peer] of room) {
        if (id !== peerId && peer.readyState === peer.OPEN) peer.send(envelope);
      }
    }
  });

  ws.on('close', () => {
    if (room.get(peerId) === ws) room.delete(peerId);
    console.log(`[-] ${peerId} left room ${roomId} (${room.size} left)`);
    if (room.size === 0) rooms.delete(roomId);
  });

  ws.on('error', () => {});
});

// Keep connections alive through proxies/load balancers that drop idle sockets.
setInterval(() => {
  for (const room of rooms.values()) {
    for (const ws of room.values()) {
      if (ws.readyState === ws.OPEN) ws.ping();
    }
  }
}, 25000);

httpServer.listen(PORT, () => {
  console.log(`voidstrike relay server listening on :${PORT}`);
});
