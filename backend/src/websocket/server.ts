import { WebSocketServer, WebSocket } from 'ws';
import type { WSEvent } from '../types';

let wss: WebSocketServer | null = null;

// Map of assignmentId -> Set of clients watching it
const subscribers = new Map<string, Set<WebSocket>>();

export function initWebSocketServer(port: number): WebSocketServer {
  wss = new WebSocketServer({ port });

  console.log(`🔌 WebSocket server started on port ${port}`);

  wss.on('connection', (ws: WebSocket, req) => {
    const url = new URL(req.url || '/', `http://localhost`);
    const assignmentId = url.searchParams.get('assignmentId');

    console.log(`WS client connected${assignmentId ? ` (watching: ${assignmentId})` : ''}`);

    if (assignmentId) {
      subscribe(assignmentId, ws);
    }

    // Handle subscription messages
    ws.on('message', (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString());
        if (msg.type === 'subscribe' && msg.assignmentId) {
          subscribe(msg.assignmentId, ws);
        } else if (msg.type === 'unsubscribe' && msg.assignmentId) {
          unsubscribe(msg.assignmentId, ws);
        }
      } catch {
        // ignore malformed messages
      }
    });

    ws.on('close', () => {
      // Remove from all subscription sets
      for (const [id, clients] of subscribers.entries()) {
        clients.delete(ws);
        if (clients.size === 0) subscribers.delete(id);
      }
    });

    ws.on('error', (err) => {
      console.error('WS error:', err.message);
    });

    // Send heartbeat
    ws.send(JSON.stringify({ type: 'connected', timestamp: Date.now() }));
  });

  // Heartbeat to keep connections alive
  const heartbeat = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    });
  }, 30000);

  wss.on('close', () => clearInterval(heartbeat));

  return wss;
}

function subscribe(assignmentId: string, ws: WebSocket): void {
  if (!subscribers.has(assignmentId)) {
    subscribers.set(assignmentId, new Set());
  }
  subscribers.get(assignmentId)!.add(ws);
}

function unsubscribe(assignmentId: string, ws: WebSocket): void {
  subscribers.get(assignmentId)?.delete(ws);
}

export function broadcastToAssignment(assignmentId: string, event: WSEvent): void {
  const clients = subscribers.get(assignmentId);
  if (!clients) return;

  const payload = JSON.stringify(event);

  clients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    } else {
      clients.delete(ws);
    }
  });
}

export function broadcastToAll(event: WSEvent): void {
  if (!wss) return;
  const payload = JSON.stringify(event);
  wss.clients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  });
}

export function getWss(): WebSocketServer | null {
  return wss;
}
