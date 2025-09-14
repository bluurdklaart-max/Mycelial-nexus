
import { useState, useEffect, useRef, useCallback } from 'react';
import type { WebSocketMessage, ChatMessage, BiochemicalSignal } from '@shared/schema';

interface WebSocketState {
  isConnected: boolean;
  lastMessage: WebSocketMessage | null;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  error: string | null;
}

interface UseWebSocketReturn extends WebSocketState {
  sendMessage: (message: WebSocketMessage) => boolean;
  sendChatMessage: (message: ChatMessage) => boolean;
  sendBiochemicalSignal: (signal: BiochemicalSignal, intensity: number, sourceEntityId?: string, targetEntityId?: string) => boolean;
  reconnect: () => void;
  disconnect: () => void;
}

export function useWebSocket(url?: string): UseWebSocketReturn {
  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    lastMessage: null,
    connectionStatus: 'disconnected',
    error: null
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 10;
  const reconnectInterval = 3000;

  // Determine WebSocket URL
  const wsUrl = url || (() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  })();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.CONNECTING || 
        wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setState(prev => ({ 
      ...prev, 
      connectionStatus: 'connecting', 
      error: null 
    }));

    try {
      console.log('Attempting WebSocket connection to:', wsUrl);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('Connected to Mycelial AI biochemical network');
        setState(prev => ({
          ...prev,
          isConnected: true,
          connectionStatus: 'connected',
          error: null
        }));
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          setState(prev => ({
            ...prev,
            lastMessage: message
          }));
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.onclose = (event) => {
        console.log('WebSocket connection closed:', event.code, event.reason);
        setState(prev => ({
          ...prev,
          isConnected: false,
          connectionStatus: 'disconnected'
        }));
        wsRef.current = null;

        // Attempt to reconnect unless it was a manual disconnect
        if (event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current += 1;
          console.log(`Attempting to reconnect (${reconnectAttemptsRef.current}/${maxReconnectAttempts})...`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectInterval * reconnectAttemptsRef.current);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setState(prev => ({
          ...prev,
          connectionStatus: 'error',
          error: 'Connection error occurred'
        }));
      };

    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      setState(prev => ({
        ...prev,
        connectionStatus: 'error',
        error: `Failed to connect: ${error}`
      }));
    }
  }, [wsUrl]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close(1000, 'Manual disconnect');
      wsRef.current = null;
    }
    
    setState(prev => ({
      ...prev,
      isConnected: false,
      connectionStatus: 'disconnected',
      error: null
    }));
  }, []);

  const sendMessage = useCallback((message: WebSocketMessage): boolean => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(message));
        return true;
      } catch (error) {
        console.error('Failed to send WebSocket message:', error);
        return false;
      }
    }
    return false;
  }, []);

  const sendChatMessage = useCallback((message: ChatMessage): boolean => {
    return sendMessage({
      type: 'chat_message',
      payload: message,
      timestamp: Date.now()
    });
  }, [sendMessage]);

  const sendBiochemicalSignal = useCallback((
    signal: BiochemicalSignal, 
    intensity: number, 
    sourceEntityId?: string, 
    targetEntityId?: string
  ): boolean => {
    return sendMessage({
      type: 'biochemical_signal',
      payload: {
        signal,
        intensity,
        sourceEntityId,
        targetEntityId
      },
      timestamp: Date.now()
    });
  }, [sendMessage]);

  const reconnect = useCallback(() => {
    disconnect();
    setTimeout(connect, 1000);
  }, [connect, disconnect]);

  // Initialize connection on mount
  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  // Ping-pong heartbeat to maintain connection
  useEffect(() => {
    if (!state.isConnected) return;

    const heartbeat = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        sendMessage({
          type: 'system_status',
          payload: { ping: true },
          timestamp: Date.now()
        });
      }
    }, 30000); // Send heartbeat every 30 seconds

    return () => clearInterval(heartbeat);
  }, [state.isConnected, sendMessage]);

  return {
    ...state,
    sendMessage,
    sendChatMessage,
    sendBiochemicalSignal,
    reconnect,
    disconnect
  };
}

export default useWebSocket;
