
import { WebSocket, WebSocketServer } from 'ws';
import { IncomingMessage } from 'http';
import { Server } from 'http';

interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: number;
}

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({ 
    server,
    path: '/ws'
  });

  wss.on('connection', (ws: WebSocket, request: IncomingMessage) => {
    console.log('WebSocket client connected');

    // Send initial system status
    ws.send(JSON.stringify({
      type: 'system_status',
      payload: { connected: true },
      timestamp: Date.now()
    }));

    // Handle incoming messages
    ws.on('message', (data: Buffer) => {
      try {
        const message: WebSocketMessage = JSON.parse(data.toString());
        handleWebSocketMessage(ws, message);
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    });

    // Handle connection close
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });

    // Send periodic pings to keep connection alive
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'system_status',
          payload: { ping: true },
          timestamp: Date.now()
        }));
      }
    }, 30000);

    ws.on('close', () => {
      clearInterval(pingInterval);
    });
  });

  return wss;
}

function handleWebSocketMessage(ws: WebSocket, message: WebSocketMessage) {
  switch (message.type) {
    case 'ping':
      ws.send(JSON.stringify({
        type: 'pong',
        payload: {},
        timestamp: Date.now()
      }));
      break;
    
    case 'biochemical_update':
      // Broadcast biochemical updates to all clients
      broadcast(message);
      break;
    
    default:
      console.log('Unknown WebSocket message type:', message.type);
  }
}

function broadcast(message: WebSocketMessage) {
  // This would broadcast to all connected clients
  // Implementation depends on your specific needs
  console.log('Broadcasting message:', message.type);
}
