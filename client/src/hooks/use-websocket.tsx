import { useState, useEffect, useCallback, useRef } from 'react';
import type { BiochemicalSignal } from '@shared/schema';

interface BiochemicalStreamData {
  entityId: string;
  signals: Record<BiochemicalSignal, number>;
  timestamp: number;
  biomeId: string;
  hemisphere?: 'left' | 'right';
}

interface EntityCommunication {
  fromEntityId: string;
  toEntityId?: string;
  message: string;
  biochemicalContext: Record<BiochemicalSignal, number>;
  messageType: 'direct' | 'broadcast' | 'biome';
  timestamp: number;
}

interface WebSocketHookReturn {
  isConnected: boolean;
  lastMessage: any;
  connectionError: string | null;
  sendMessage: (message: any) => void;
  registerEntity: (entityId: string, biochemicalProfile: Record<BiochemicalSignal, number>) => void;
  updateBiochemicalState: (signals: Record<BiochemicalSignal, number>, hemisphere?: 'left' | 'right') => void;
  sendEntityCommunication: (communication: Omit<EntityCommunication, 'fromEntityId' | 'timestamp'>) => void;
  requestLLMResponse: (prompt: string, context: any, entityPersonality?: string) => void;
  subscribe: (channels: string[]) => void;
  biochemicalStreams: BiochemicalStreamData[];
  systemStatus: any;
}

export function useWebSocket(): WebSocketHookReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [biochemicalStreams, setBiochemicalStreams] = useState<BiochemicalStreamData[]>([]);
  const [systemStatus, setSystemStatus] = useState<any>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const registeredEntityId = useRef<string | null>(null);
  const subscriptions = useRef<Set<string>>(new Set());

  const connect = useCallback(() => {
    try {
      // Fix WebSocket URL construction for Replit
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.hostname;
      let wsUrl;

      // Handle Replit's specific hostname pattern
      if (host.includes('.replit.dev')) {
        wsUrl = `${protocol}//${host}/ws`;
      } else {
        const port = window.location.port ? `:${window.location.port}` : '';
        wsUrl = `${protocol}//${host}${port}/ws`;
      }

      console.log('🔌 Attempting WebSocket connection to:', wsUrl);

      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('✅ Connected to Mycelial AI biochemical network');
        setIsConnected(true);
        setConnectionError(null);

        // Re-register entity if we were previously registered
        if (registeredEntityId.current) {
          sendMessage({
            type: 'register_entity',
            payload: { entityId: registeredEntityId.current }
          });
        }

        // Re-subscribe to channels
        if (subscriptions.current.size > 0) {
          sendMessage({
            type: 'subscribe',
            payload: { channels: Array.from(subscriptions.current) }
          });
        }
      };

      wsRef.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          setLastMessage(message);

          // Handle specific message types
          switch (message.type) {
            case 'biochemical_stream':
              setBiochemicalStreams(prev => {
                const updated = prev.filter(stream => stream.entityId !== message.payload.entityId);
                updated.push(message.payload);
                return updated;
              });
              break;

            case 'ecosystem_biochemical_state':
              setBiochemicalStreams(message.payload.entities || []);
              break;

            case 'system_status':
              if (message.payload.systemStatus) {
                setSystemStatus(message.payload.systemStatus);
              }
              break;

            case 'connection_established':
              setSystemStatus(message.payload.systemStatus);
              break;
          }
        } catch (error) {
          console.error('📱 Error parsing WebSocket message:', error);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log('🔌 WebSocket connection closed:', event.code, event.reason);
        setIsConnected(false);

        // Attempt to reconnect unless it was a clean close
        if (event.code !== 1000) {
          setConnectionError('Connection lost, attempting to reconnect...');
          reconnectTimeoutRef.current = setTimeout(connect, 5000);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('📱 WebSocket error:', error);
        setConnectionError('Connection error occurred');
      };

    } catch (error) {
      console.error('📱 Failed to create WebSocket connection:', error);
      setConnectionError('Failed to establish connection');
    }
  }, []);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close(1000, 'Client disconnect');
      wsRef.current = null;
    }

    setIsConnected(false);
    setConnectionError(null);
  }, []);

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        ...message,
        timestamp: Date.now()
      }));
    } else {
      console.warn('📱 Cannot send message: WebSocket not connected');
    }
  }, []);

  const registerEntity = useCallback((entityId: string, biochemicalProfile: Record<BiochemicalSignal, number>) => {
    registeredEntityId.current = entityId;
    sendMessage({
      type: 'register_entity',
      payload: { entityId, biochemicalProfile }
    });
  }, [sendMessage]);

  const updateBiochemicalState = useCallback((signals: Record<BiochemicalSignal, number>, hemisphere?: 'left' | 'right') => {
    if (!registeredEntityId.current) return;

    sendMessage({
      type: 'biochemical_update',
      payload: {
        signals,
        hemisphere,
        timestamp: Date.now()
      }
    });
  }, [sendMessage]);

  const sendEntityCommunication = useCallback((communication: Omit<EntityCommunication, 'fromEntityId' | 'timestamp'>) => {
    if (!registeredEntityId.current) return;

    sendMessage({
      type: 'entity_communication',
      payload: {
        ...communication,
        fromEntityId: registeredEntityId.current,
        timestamp: Date.now()
      }
    });
  }, [sendMessage]);

  const requestLLMResponse = useCallback((prompt: string, context: any, entityPersonality?: string) => {
    sendMessage({
      type: 'llm_request',
      payload: { prompt, context, entityPersonality }
    });
  }, [sendMessage]);

  const subscribe = useCallback((channels: string[]) => {
    channels.forEach(channel => subscriptions.current.add(channel));
    sendMessage({
      type: 'subscribe',
      payload: { channels }
    });
  }, [sendMessage]);

  // Initialize connection
  useEffect(() => {
    connect();
    return disconnect;
  }, [connect, disconnect]);

  // Auto-subscribe to essential channels
  useEffect(() => {
    if (isConnected) {
      subscribe(['biochemical_stream', 'ecosystem_biochemical_state', 'system_status']);
    }
  }, [isConnected, subscribe]);

  return {
    isConnected,
    lastMessage,
    connectionError,
    sendMessage,
    registerEntity,
    updateBiochemicalState,
    sendEntityCommunication,
    requestLLMResponse,
    subscribe,
    biochemicalStreams,
    systemStatus
  };
}