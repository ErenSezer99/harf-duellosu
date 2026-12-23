import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PAYLOAD_BYTES = 256 * 1024; // 256 KB safety limit

function encodeFrame(opcode, payloadBuffer) {
  const len = payloadBuffer.length;
  let header;

  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }

  return Buffer.concat([header, payloadBuffer]);
}

export class WsClient extends EventEmitter {
  constructor(socket) {
    super();
    this.socket = socket;
    this.isOpen = true;
    this.isAlive = true;
    this._buffer = Buffer.alloc(0);
    this._fragments = [];
    this._fragmentOpcode = null;

    socket.on('data', chunk => this._onData(chunk));
    socket.on('close', () => this._handleClose());
    socket.on('error', () => this._handleClose());
  }

  send(text) {
    if (!this.isOpen) return;
    const payload = Buffer.from(String(text), 'utf8');
    try {
      this.socket.write(encodeFrame(0x1, payload));
    } catch {
      this._handleClose();
    }
  }

  sendJSON(obj) {
    this.send(JSON.stringify(obj));
  }

  ping() {
    if (!this.isOpen) return;
    try {
      this.socket.write(encodeFrame(0x9, Buffer.alloc(0)));
    } catch {
      this._handleClose();
    }
  }

  close(code = 1000) {
    if (!this.isOpen) return;
    this.isOpen = false;
    try {
      const payload = Buffer.alloc(2);
      payload.writeUInt16BE(code, 0);
      this.socket.write(encodeFrame(0x8, payload));
      this.socket.end();
    } catch {
      this.socket.destroy();
    }
    this.emit('close');
  }

  _handleClose() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.emit('close');
  }

  _onData(chunk) {
    this._buffer = Buffer.concat([this._buffer, chunk]);

    while (this._buffer.length >= 2) {
      const b0 = this._buffer[0];
      const b1 = this._buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this._buffer.length < 4) return;
        payloadLen = this._buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this._buffer.length < 10) return;
        const bigLen = this._buffer.readBigUInt64BE(2);
        if (bigLen > BigInt(MAX_PAYLOAD_BYTES)) {
          this.close(1009);
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      if (payloadLen > MAX_PAYLOAD_BYTES) {
        this.close(1009);
        return;
      }

      const maskLen = masked ? 4 : 0;
      const totalLen = offset + maskLen + payloadLen;
      if (this._buffer.length < totalLen) return;

      const payload = Buffer.allocUnsafe(payloadLen);
      if (masked) {
        const maskOffset = offset;
        const dataOffset = offset + 4;
        for (let i = 0; i < payloadLen; i++) {
          payload[i] = this._buffer[dataOffset + i] ^ this._buffer[maskOffset + (i & 3)];
        }
      } else {
        this._buffer.copy(payload, 0, offset, offset + payloadLen);
      }

      this._buffer = this._buffer.subarray(totalLen);

      if (opcode === 0x8) {
        this.close(1000);
        return;
      }
      if (opcode === 0x9) {
        // Ping -> Pong
        this.isAlive = true;
        if (this.isOpen) {
          try {
            this.socket.write(encodeFrame(0xa, payload));
          } catch {
            this._handleClose();
          }
        }
        continue;
      }
      if (opcode === 0xa) {
        this.isAlive = true;
        continue;
      }
      if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          this.emit('message', payload.toString('utf8'));
        } else {
          this._fragmentOpcode = opcode;
          this._fragments = [payload];
        }
      } else if (opcode === 0x0 && this._fragmentOpcode !== null) {
        this._fragments.push(payload);
        if (fin) {
          const full = Buffer.concat(this._fragments);
          this._fragments = [];
          this._fragmentOpcode = null;
          this.emit('message', full.toString('utf8'));
        }
      }
    }
  }
}

export function attachWebSocketServer(httpServer, onConnection) {
  const clients = new Set();

  httpServer.on('upgrade', (req, socket) => {
    const upgradeHeader = (req.headers.upgrade || '').toLowerCase();
    const key = req.headers['sec-websocket-key'];
    if (upgradeHeader !== 'websocket' || !key) {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    const accept = crypto
      .createHash('sha1')
      .update(key + WS_GUID)
      .digest('base64');

    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );

    const client = new WsClient(socket);
    clients.add(client);
    client.on('close', () => clients.delete(client));
    onConnection(client, req);
  });

  // Periodic keepalive ping
  const interval = setInterval(() => {
    for (const client of clients) {
      if (!client.isAlive) {
        client.close(1001);
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 25000);

  interval.unref();

  return {
    clients,
    close() {
      clearInterval(interval);
      for (const c of clients) c.close(1001);
    }
  };
}
