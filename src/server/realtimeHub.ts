import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';

interface ConnectedClient {
  ws: WebSocket;
  userId: string;
  role: string;
  district?: string;
  isAlive: boolean;
}

class RealtimeHub {
  private wss: WebSocketServer | null = null;
  private clients = new Set<ConnectedClient>();

  public init(server: http.Server, jwtSecret: string): void {
    if (this.wss) return;
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocket) => {
      const client: ConnectedClient = {
        ws,
        userId: `guest_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        role: 'guest',
        isAlive: true,
      };
      this.clients.add(client);
      this.broadcastLiveCount();

      ws.on('pong', () => {
        client.isAlive = true;
      });

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          if (msg?.type === 'auth') {
            if (typeof msg.token === 'string' && msg.token.length > 10) {
              try {
                const decoded = jwt.verify(msg.token, jwtSecret) as {
                  id: string;
                  role: string;
                };
                client.userId = decoded.id;
                client.role = decoded.role || 'worker';
              } catch {
                // Keep guest identity if invalid token
              }
            } else if (typeof msg.guestId === 'string' && msg.guestId.startsWith('guest_')) {
              client.userId = msg.guestId;
              client.role = 'guest';
            }
            if (typeof msg.district === 'string') {
              client.district = msg.district;
            }
            this.sendRaw(ws, {
              type: 'auth:ack',
              userId: client.userId,
              role: client.role,
              liveVisitors: this.getLiveVisitorCount(),
            });
          } else if (msg?.type === 'ping') {
            this.sendRaw(ws, { type: 'pong', liveVisitors: this.getLiveVisitorCount() });
          }
        } catch {
          // ignore malformed frames
        }
      });

      ws.on('close', () => {
        this.clients.delete(client);
        this.broadcastLiveCount();
      });

      ws.on('error', () => {
        this.clients.delete(client);
      });
    });

    // Heartbeat sweep every 30s
    const interval = setInterval(() => {
      this.clients.forEach((client) => {
        if (!client.isAlive) {
          this.clients.delete(client);
          try {
            client.ws.terminate();
          } catch {
            // ignore
          }
          return;
        }
        client.isAlive = false;
        try {
          client.ws.ping();
        } catch {
          // ignore
        }
      });
    }, 30000);

    this.wss.on('close', () => clearInterval(interval));
  }

  private sendRaw(ws: WebSocket, payload: unknown): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  public getLiveVisitorCount(): number {
    let open = 0;
    this.clients.forEach((c) => {
      if (c.ws.readyState === WebSocket.OPEN) open++;
    });
    return open;
  }

  public broadcastLiveCount(): void {
    const count = this.getLiveVisitorCount();
    this.broadcastAll({ type: 'stats:liveVisitors', liveVisitors: count });
  }

  public sendToUser(userId: string, payload: unknown): void {
    this.clients.forEach((c) => {
      if (c.userId === userId || c.role === 'admin') {
        this.sendRaw(c.ws, payload);
      }
    });
  }

  public sendToExactUser(userId: string, payload: unknown): void {
    this.clients.forEach((c) => {
      if (c.userId === userId) {
        this.sendRaw(c.ws, payload);
      }
    });
  }

  public broadcastToDistrictOrRole(district: string | undefined, payload: unknown): void {
    this.clients.forEach((c) => {
      if (
        c.role === 'admin' ||
        c.role === 'worker' ||
        c.role === 'contractor' ||
        (district && c.district && c.district.toLowerCase() === district.toLowerCase())
      ) {
        this.sendRaw(c.ws, payload);
      }
    });
  }

  public broadcastAll(payload: unknown): void {
    this.clients.forEach((c) => this.sendRaw(c.ws, payload));
  }
}

export const realtimeHub = new RealtimeHub();
