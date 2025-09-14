
import { WebSocket, WebSocketServer } from 'ws';
import { IncomingMessage } from 'http';
import { storage } from './storage';
import { llmService } from './llm-service';
import { cooperativeLearning } from './cooperative-learning';
import type { BiochemicalSignal } from '../shared/schema';

interface WebSocketClient {
  ws: WebSocket;
  id: string;
  entityId?: string;
  subscriptions: Set<string>;
  lastSeen: number;
}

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

class WebSocketManager {
  private wss: WebSocketServer;
  private clients = new Map<string, WebSocketClient>();
  private biochemicalStreams = new Map<string, BiochemicalStreamData>();
  private heartbeatInterval: NodeJS.Timeout;
  private biochemicalBroadcastInterval: NodeJS.Timeout;

  constructor() {
    this.wss = new WebSocketServer({ noServer: true });
    this.setupWebSocketServer();
    this.startHeartbeat();
    this.startBiochemicalBroadcast();
  }

  private setupWebSocketServer() {
    this.wss.on('connection', (ws: WebSocket, request: IncomingMessage) => {
      const clientId = this.generateClientId();
      console.log(`🔌 New WebSocket connection: ${clientId}`);

      const client: WebSocketClient = {
        ws,
        id: clientId,
        subscriptions: new Set(),
        lastSeen: Date.now()
      };

      this.clients.set(clientId, client);

      // Send initial system status
      this.sendToClient(clientId, {
        type: 'connection_established',
        payload: {
          clientId,
          systemStatus: llmService.getSystemStatus(),
          timestamp: Date.now()
        }
      });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleClientMessage(clientId, message);
        } catch (error) {
          console.error('📱 Invalid WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        console.log(`🔌 WebSocket disconnected: ${clientId}`);
        this.clients.delete(clientId);
        
        // Clean up biochemical streams
        if (client.entityId) {
          this.biochemicalStreams.delete(client.entityId);
        }
      });

      ws.on('error', (error) => {
        console.error(`📱 WebSocket error for ${clientId}:`, error);
      });
    });
  }

  private async handleClientMessage(clientId: string, message: any) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.lastSeen = Date.now();

    switch (message.type) {
      case 'register_entity':
        await this.handleEntityRegistration(clientId, message.payload);
        break;

      case 'biochemical_update':
        await this.handleBiochemicalUpdate(clientId, message.payload);
        break;

      case 'entity_communication':
        await this.handleEntityCommunication(clientId, message.payload);
        break;

      case 'llm_request':
        await this.handleLLMRequest(clientId, message.payload);
        break;

      case 'subscribe':
        this.handleSubscription(clientId, message.payload);
        break;

      case 'system_ping':
        this.sendToClient(clientId, {
          type: 'system_pong',
          payload: { timestamp: Date.now() }
        });
        break;

      default:
        console.log(`📱 Unknown message type: ${message.type}`);
    }
  }

  private async handleEntityRegistration(clientId: string, payload: any) {
    const { entityId, biochemicalProfile } = payload;
    
    try {
      const entity = await storage.getEntity(entityId);
      if (!entity) {
        this.sendToClient(clientId, {
          type: 'error',
          payload: { message: 'Entity not found' }
        });
        return;
      }

      const client = this.clients.get(clientId);
      if (client) {
        client.entityId = entityId;
        
        // Initialize biochemical stream
        this.biochemicalStreams.set(entityId, {
          entityId,
          signals: biochemicalProfile || entity.biochemicalProfile,
          timestamp: Date.now(),
          biomeId: entity.currentBiome
        });

        this.sendToClient(clientId, {
          type: 'entity_registered',
          payload: {
            entityId,
            entity: entity,
            biochemicalProfile: entity.biochemicalProfile
          }
        });

        console.log(`👤 Entity registered: ${entity.name} (${entityId})`);
      }
    } catch (error) {
      console.error('👤 Entity registration error:', error);
      this.sendToClient(clientId, {
        type: 'error',
        payload: { message: 'Registration failed' }
      });
    }
  }

  private async handleBiochemicalUpdate(clientId: string, payload: BiochemicalStreamData) {
    const client = this.clients.get(clientId);
    if (!client || !client.entityId) return;

    try {
      // Update local stream data
      this.biochemicalStreams.set(client.entityId, {
        ...payload,
        entityId: client.entityId,
        timestamp: Date.now()
      });

      // Update entity in storage
      const entity = await storage.getEntity(client.entityId);
      if (entity) {
        await storage.updateEntity(client.entityId, {
          biochemicalProfile: payload.signals
        });

        // Broadcast biochemical changes to subscribers
        this.broadcastToSubscribers('biochemical_stream', {
          entityId: client.entityId,
          signals: payload.signals,
          timestamp: Date.now(),
          biomeId: entity.currentBiome,
          hemisphere: payload.hemisphere
        });

        // Log cooperative learning opportunity
        await cooperativeLearning.recordPositiveInteraction(
          client.entityId,
          'biochemical_update',
          payload.signals
        );
      }
    } catch (error) {
      console.error('🧪 Biochemical update error:', error);
    }
  }

  private async handleEntityCommunication(clientId: string, payload: EntityCommunication) {
    const client = this.clients.get(clientId);
    if (!client || !client.entityId) return;

    try {
      const fromEntity = await storage.getEntity(client.entityId);
      if (!fromEntity) return;

      // Process message through dual-LLM system for response generation
      if (payload.toEntityId) {
        const toEntity = await storage.getEntity(payload.toEntityId);
        if (toEntity) {
          // Generate LLM response from target entity
          const llmResponse = await llmService.processWithDualHemisphere(
            payload.message,
            {
              currentState: payload.biochemicalContext,
              environmentalFactors: { biome: toEntity.currentBiome }
            },
            toEntity.personality
          );

          // Send response back to communication initiator
          this.sendToClient(clientId, {
            type: 'entity_response',
            payload: {
              fromEntityId: payload.toEntityId,
              toEntityId: payload.fromEntityId,
              message: llmResponse.content,
              biochemicalSignature: llmResponse.biochemicalSignature,
              hemisphere: llmResponse.hemisphere,
              timestamp: Date.now()
            }
          });

          // Update target entity's biochemical state based on interaction
          await storage.updateEntity(payload.toEntityId, {
            biochemicalProfile: {
              ...toEntity.biochemicalProfile,
              ...llmResponse.biochemicalSignature
            }
          });

          // Log cooperative learning
          await cooperativeLearning.learnFromInteraction(
            payload.message,
            llmResponse.content,
            llmResponse.biochemicalSignature,
            payload.toEntityId
          );
        }
      }

      // Broadcast to biome if it's a biome-wide message
      if (payload.messageType === 'biome') {
        this.broadcastToBiome(fromEntity.currentBiome, {
          type: 'biome_communication',
          payload: {
            ...payload,
            entityName: fromEntity.name,
            timestamp: Date.now()
          }
        });
      }

      // Log activity
      await storage.logActivity({
        entityId: client.entityId,
        activityType: 'communication',
        description: `Sent ${payload.messageType} message: "${payload.message.substring(0, 50)}..."`,
        biomeId: fromEntity.currentBiome,
        biochemicalImpact: payload.biochemicalContext
      });

    } catch (error) {
      console.error('💬 Entity communication error:', error);
    }
  }

  private async handleLLMRequest(clientId: string, payload: any) {
    const client = this.clients.get(clientId);
    if (!client) return;

    try {
      const { prompt, context, entityPersonality } = payload;
      
      // Process through dual-LLM system
      const response = await llmService.processWithDualHemisphere(
        prompt,
        context,
        entityPersonality
      );

      this.sendToClient(clientId, {
        type: 'llm_response',
        payload: response
      });

    } catch (error) {
      console.error('🤖 LLM request error:', error);
      this.sendToClient(clientId, {
        type: 'error',
        payload: { message: error.message }
      });
    }
  }

  private handleSubscription(clientId: string, payload: any) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const { channels } = payload;
    
    if (Array.isArray(channels)) {
      channels.forEach(channel => client.subscriptions.add(channel));
    }

    this.sendToClient(clientId, {
      type: 'subscribed',
      payload: { channels: Array.from(client.subscriptions) }
    });
  }

  private broadcastToSubscribers(channel: string, data: any) {
    this.clients.forEach((client) => {
      if (client.subscriptions.has(channel) || client.subscriptions.has('all')) {
        this.sendToClient(client.id, {
          type: channel,
          payload: data
        });
      }
    });
  }

  private broadcastToBiome(biomeId: string, message: any) {
    this.clients.forEach(async (client) => {
      if (client.entityId) {
        const entity = await storage.getEntity(client.entityId);
        if (entity && entity.currentBiome === biomeId) {
          client.ws.send(JSON.stringify(message));
        }
      }
    });
  }

  private sendToClient(clientId: string, message: any) {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify({
        ...message,
        timestamp: message.timestamp || Date.now()
      }));
    }
  }

  private startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      const now = Date.now();
      
      this.clients.forEach((client, clientId) => {
        if (now - client.lastSeen > 60000) { // 1 minute timeout
          console.log(`💔 Client timeout: ${clientId}`);
          client.ws.terminate();
          this.clients.delete(clientId);
        } else if (client.ws.readyState === WebSocket.OPEN) {
          // Send heartbeat
          this.sendToClient(clientId, {
            type: 'system_status',
            payload: {
              ping: true,
              systemStatus: llmService.getSystemStatus()
            }
          });
        }
      });
    }, 30000); // Every 30 seconds
  }

  private startBiochemicalBroadcast() {
    this.biochemicalBroadcastInterval = setInterval(() => {
      // Broadcast current biochemical state of all entities
      const biochemicalSnapshot = Array.from(this.biochemicalStreams.values());
      
      if (biochemicalSnapshot.length > 0) {
        this.broadcastToSubscribers('ecosystem_biochemical_state', {
          entities: biochemicalSnapshot,
          timestamp: Date.now()
        });
      }
    }, 5000); // Every 5 seconds
  }

  private generateClientId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  handleUpgrade(request: IncomingMessage, socket: any, head: Buffer) {
    this.wss.handleUpgrade(request, socket, head, (ws) => {
      this.wss.emit('connection', ws, request);
    });
  }

  getConnectionCount(): number {
    return this.clients.size;
  }

  getBiochemicalStreams(): BiochemicalStreamData[] {
    return Array.from(this.biochemicalStreams.values());
  }

  broadcastToAll(message: any) {
    this.clients.forEach((client) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(JSON.stringify({
          ...message,
          timestamp: message.timestamp || Date.now()
        }));
      }
    });
  }
}

export const websocketManager = new WebSocketManager();
