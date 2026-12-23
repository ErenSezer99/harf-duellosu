import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { attachWebSocketServer } from './wsLite.js';
import {
  PRESET_PROFILES,
  createGame,
  startNextRound,
  makeGuess,
  getPublicGameState
} from './shared/gameEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const SHARED_DIR = path.resolve(__dirname, 'shared');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

export function createAppServer() {
  const rooms = new Map();

  function generateRoomCode() {
    for (let attempt = 0; attempt < 100; attempt++) {
      const code = String(Math.floor(1000 + Math.random() * 9000));
      if (!rooms.has(code)) return code;
    }
    return String(Math.floor(10000 + Math.random() * 89999));
  }

  function sanitizeName(raw, fallback) {
    const cleaned = String(raw || '').trim().slice(0, 16);
    return cleaned || fallback;
  }

  function broadcastRoom(room) {
    for (const [playerId, client] of room.sockets.entries()) {
      if (!client.isOpen) continue;
      client.sendJSON({
        type: 'room_state',
        you: playerId,
        room: {
          code: room.code,
          hostId: room.hostId,
          settings: room.settings,
          players: room.players.map(p => ({
            id: p.id,
            name: p.name,
            avatar: p.avatar,
            color: p.color,
            connected: p.connected
          })),
          game: room.game ? getPublicGameState(room.game, playerId) : null
        }
      });
    }
  }

  function removePlayerFromRoom(room, playerId) {
    room.sockets.delete(playerId);

    if (!room.game) {
      room.players = room.players.filter(p => p.id !== playerId);
    } else {
      const target = room.players.find(p => p.id === playerId);
      if (target) target.connected = false;
    }

    const activeConnections = [...room.sockets.values()].filter(c => c.isOpen).length;
    if (activeConnections === 0 || room.players.length === 0) {
      rooms.delete(room.code);
      return;
    }

    const hostStillConnected = room.players.some(p => p.id === room.hostId && p.connected);
    if (!hostStillConnected) {
      const nextHost = room.players.find(p => p.connected) || room.players[0];
      if (nextHost) room.hostId = nextHost.id;
    }

    broadcastRoom(room);
  }

  const httpServer = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, activeRooms: rooms.size }));
      return;
    }

    let baseDir = PUBLIC_DIR;
    let relPath = pathname === '/' ? '/index.html' : pathname;

    if (pathname.startsWith('/shared/')) {
      baseDir = SHARED_DIR;
      relPath = pathname.slice('/shared'.length);
    }

    const targetPath = path.resolve(baseDir, '.' + relPath);
    if (!targetPath.startsWith(baseDir + path.sep) && targetPath !== baseDir) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Erişim reddedildi');
      return;
    }

    try {
      const stat = await fs.stat(targetPath);
      if (!stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Bulunamadı');
        return;
      }
      const ext = path.extname(targetPath).toLowerCase();
      const content = await fs.readFile(targetPath);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(content);
    } catch {
      if (!pathname.startsWith('/api/') && !pathname.startsWith('/shared/') && !path.extname(pathname)) {
        try {
          const indexContent = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'));
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
          res.end(indexContent);
          return;
        } catch {
          // fall through
        }
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Dosya bulunamadı');
    }
  });

  const wss = attachWebSocketServer(httpServer, client => {
    let currentRoom = null;
    let currentPlayerId = null;

    function sendError(message) {
      client.sendJSON({ type: 'error', message });
    }

    client.on('message', raw => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        sendError('Geçersiz mesaj biçimi.');
        return;
      }

      const type = msg?.type;

      if (type === 'create_room') {
        if (currentRoom && currentPlayerId) {
          removePlayerFromRoom(currentRoom, currentPlayerId);
        }

        const code = generateRoomCode();
        const playerId = crypto.randomBytes(6).toString('hex');
        const preset = PRESET_PROFILES[0];
        const player = {
          id: playerId,
          name: sanitizeName(msg.name, preset.name),
          avatar: msg.avatar || preset.avatar,
          color: msg.color || preset.color,
          connected: true
        };

        const settings = {
          mode: msg.settings?.mode === 'race' ? 'race' : 'shared',
          category: String(msg.settings?.category || 'karisik'),
          totalRounds: Math.max(1, Math.min(7, Number(msg.settings?.totalRounds) || 3))
        };

        const room = {
          code,
          hostId: playerId,
          settings,
          players: [player],
          sockets: new Map([[playerId, client]]),
          game: null
        };

        rooms.set(code, room);
        currentRoom = room;
        currentPlayerId = playerId;
        broadcastRoom(room);
        return;
      }

      if (type === 'join_room') {
        const code = String(msg.code || '').trim();
        const room = rooms.get(code);
        if (!room) {
          sendError('Bu kodda açık bir oda bulunamadı.');
          return;
        }
        if (room.game) {
          sendError('Bu odada oyun şu an devam ediyor.');
          return;
        }
        if (room.players.length >= 6) {
          sendError('Bu oda dolu (en fazla 6 kişi).');
          return;
        }

        if (currentRoom && currentPlayerId) {
          removePlayerFromRoom(currentRoom, currentPlayerId);
        }

        const playerId = crypto.randomBytes(6).toString('hex');
        const preset = PRESET_PROFILES[room.players.length % PRESET_PROFILES.length];
        const player = {
          id: playerId,
          name: sanitizeName(msg.name, preset.name),
          avatar: msg.avatar || preset.avatar,
          color: msg.color || preset.color,
          connected: true
        };

        room.players.push(player);
        room.sockets.set(playerId, client);
        currentRoom = room;
        currentPlayerId = playerId;
        broadcastRoom(room);
        return;
      }

      if (!currentRoom || !currentPlayerId) {
        sendError('Önce bir odaya katılmalısın.');
        return;
      }

      if (type === 'leave_room') {
        removePlayerFromRoom(currentRoom, currentPlayerId);
        currentRoom = null;
        currentPlayerId = null;
        return;
      }

      if (type === 'update_profile') {
        if (currentRoom.game) return;
        const player = currentRoom.players.find(p => p.id === currentPlayerId);
        if (!player) return;
        if (msg.name) player.name = sanitizeName(msg.name, player.name);
        if (msg.avatar) player.avatar = String(msg.avatar).slice(0, 4);
        if (msg.color) player.color = String(msg.color).slice(0, 16);
        broadcastRoom(currentRoom);
        return;
      }

      if (type === 'update_settings') {
        if (currentRoom.hostId !== currentPlayerId || currentRoom.game) return;
        if (msg.mode && ['shared', 'race'].includes(msg.mode)) {
          currentRoom.settings.mode = msg.mode;
        }
        if (msg.category) {
          currentRoom.settings.category = String(msg.category);
        }
        if (msg.totalRounds) {
          currentRoom.settings.totalRounds = Math.max(1, Math.min(7, Number(msg.totalRounds) || 3));
        }
        broadcastRoom(currentRoom);
        return;
      }

      if (type === 'start_game') {
        if (currentRoom.hostId !== currentPlayerId) {
          sendError('Oyunu sadece oda sahibi başlatabilir.');
          return;
        }
        if (currentRoom.players.length < 2) {
          sendError('Başlamak için en az 2 oyuncu gerekli.');
          return;
        }

        const { mode, category, totalRounds } = currentRoom.settings;
        currentRoom.game = createGame({
          mode,
          category,
          totalRounds,
          players: currentRoom.players
        });
        broadcastRoom(currentRoom);
        return;
      }

      if (type === 'guess') {
        if (!currentRoom.game) return;
        const res = makeGuess(currentRoom.game, currentPlayerId, String(msg.letter || ''));
        if (!res.ok) {
          sendError(res.error);
          return;
        }
        broadcastRoom(currentRoom);
        return;
      }

      if (type === 'next_round') {
        if (!currentRoom.game || currentRoom.game.phase !== 'round_end') return;
        startNextRound(currentRoom.game);
        broadcastRoom(currentRoom);
        return;
      }

      if (type === 'rematch') {
        if (!currentRoom.game || currentRoom.hostId !== currentPlayerId) return;
        const { mode, category, totalRounds } = currentRoom.settings;
        const connectedPlayers = currentRoom.players.filter(p => p.connected);
        if (connectedPlayers.length < 2) {
          sendError('Tekrar oynamak için en az 2 bağlı oyuncu gerekli.');
          return;
        }
        currentRoom.game = createGame({
          mode,
          category,
          totalRounds,
          players: connectedPlayers
        });
        broadcastRoom(currentRoom);
        return;
      }

      if (type === 'back_to_lobby') {
        if (currentRoom.hostId !== currentPlayerId) return;
        currentRoom.game = null;
        currentRoom.players = currentRoom.players.filter(p => p.connected);
        broadcastRoom(currentRoom);
        return;
      }
    });

    client.on('close', () => {
      if (currentRoom && currentPlayerId) {
        removePlayerFromRoom(currentRoom, currentPlayerId);
      }
      currentRoom = null;
      currentPlayerId = null;
    });
  });

  return { httpServer, wss, rooms };
}

function getLocalNetworkIP() {
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address;
      }
    }
  }
  return null;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const PORT = Number(process.env.PORT) || 3000;
  const { httpServer } = createAppServer();
  httpServer.listen(PORT, '0.0.0.0', () => {
    const lanIp = getLocalNetworkIP();
    console.log(`Harf Düellosu sunucusu hazır:`);
    console.log(`  Yerel:  http://localhost:${PORT}`);
    if (lanIp) {
      console.log(`  Ağ/Cep: http://${lanIp}:${PORT}`);
    }
  });
}
