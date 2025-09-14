import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertActivityLogSchema, type WebSocketMessage, type ChatMessage, type BiochemicalSignal } from "@shared/schema";
import { randomUUID } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  // API Routes
  
  // Get all entities
  app.get("/api/entities", async (req, res) => {
    try {
      const entities = await storage.getAllEntities();
      res.json(entities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch entities" });
    }
  });

  // Get specific entity
  app.get("/api/entities/:id", async (req, res) => {
    try {
      const entity = await storage.getEntity(req.params.id);
      if (!entity) {
        return res.status(404).json({ error: "Entity not found" });
      }
      res.json(entity);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch entity" });
    }
  });

  // Update entity
  app.patch("/api/entities/:id", async (req, res) => {
    try {
      const entity = await storage.updateEntity(req.params.id, req.body);
      res.json(entity);
    } catch (error) {
      res.status(500).json({ error: "Failed to update entity" });
    }
  });

  // Get all biomes
  app.get("/api/biomes", async (req, res) => {
    try {
      const biomes = await storage.getAllBiomes();
      res.json(biomes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch biomes" });
    }
  });

  // Get network connections
  app.get("/api/network-connections", async (req, res) => {
    try {
      const entityId = req.query.entityId as string | undefined;
      const connections = await storage.getNetworkConnections(entityId);
      res.json(connections);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch network connections" });
    }
  });

  // Get wisdom entries
  app.get("/api/wisdom", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const entries = await storage.getWisdomEntries(limit);
      res.json(entries);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch wisdom entries" });
    }
  });

  // Get recent activity
  app.get("/api/activity", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const activity = await storage.getRecentActivity(limit);
      res.json(activity);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch activity" });
    }
  });

  // Create wisdom entry
  app.post("/api/wisdom", async (req, res) => {
    try {
      const entry = await storage.createWisdomEntry(req.body);
      res.json(entry);
    } catch (error) {
      res.status(500).json({ error: "Failed to create wisdom entry" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket Server for real-time biochemical communication
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store active WebSocket connections
  const clients = new Set<WebSocket>();

  // Biochemical engine for processing and routing signals
  class BiochemicalEngine {
    private processingQueue: Array<{ signal: BiochemicalSignal; intensity: number; sourceEntityId?: string; targetEntityId?: string }> = [];

    constructor() {
      // Process biochemical signals every 100ms
      setInterval(() => this.processSignals(), 100);
      
      // Simulate organic ecosystem evolution every 5 seconds
      setInterval(() => this.simulateEcosystemEvolution(), 5000);
    }

    private async processSignals() {
      if (this.processingQueue.length === 0) return;

      const signals = this.processingQueue.splice(0);
      
      for (const { signal, intensity, sourceEntityId, targetEntityId } of signals) {
        await this.routeSignal(signal, intensity, sourceEntityId, targetEntityId);
      }
    }

    private async routeSignal(signal: BiochemicalSignal, intensity: number, sourceEntityId?: string, targetEntityId?: string) {
      // Update entity biochemical profiles based on signal routing
      if (sourceEntityId) {
        const entity = await storage.getEntity(sourceEntityId);
        if (entity) {
          const updatedProfile = { ...entity.biochemicalProfile };
          updatedProfile[signal] = Math.min(1.0, updatedProfile[signal] + intensity * 0.1);
          
          await storage.updateEntity(sourceEntityId, { biochemicalProfile: updatedProfile });
          
          // Broadcast signal through mycorrhizal network
          const connections = await storage.getNetworkConnections(sourceEntityId);
          
          for (const connection of connections) {
            if (connection.isActive) {
              const flow = { ...connection.biochemicalFlow };
              flow[signal] = Math.min(1.0, flow[signal] + intensity * connection.pathwayEfficiency * 0.05);
              
              await storage.updateNetworkConnection(connection.id, { biochemicalFlow: flow });
              
              // Propagate to connected entity
              const connectedEntityId = connection.sourceEntityId === sourceEntityId 
                ? connection.targetEntityId 
                : connection.sourceEntityId;
              
              this.queueSignal(signal, intensity * connection.pathwayEfficiency * 0.3, connectedEntityId);
            }
          }
        }
      }

      // Update biome chemistry based on entity presence and activity
      const entities = await storage.getAllEntities();
      const biomes = await storage.getAllBiomes();
      
      for (const biome of biomes) {
        const entitiesInBiome = entities.filter(e => e.currentBiome === biome.id);
        
        if (entitiesInBiome.length > 0) {
          const avgBiochemistry: Record<BiochemicalSignal, number> = {
            trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
          };
          
          // Average biochemical levels from entities in biome
          entitiesInBiome.forEach(entity => {
            Object.keys(avgBiochemistry).forEach(key => {
              avgBiochemistry[key as BiochemicalSignal] += entity.biochemicalProfile[key as BiochemicalSignal];
            });
          });
          
          Object.keys(avgBiochemistry).forEach(key => {
            avgBiochemistry[key as BiochemicalSignal] /= entitiesInBiome.length;
          });
          
          // Blend with existing biome chemistry
          const updatedProfile = { ...biome.chemicalProfile };
          Object.keys(updatedProfile).forEach(key => {
            updatedProfile[key as BiochemicalSignal] = 
              updatedProfile[key as BiochemicalSignal] * 0.9 + 
              avgBiochemistry[key as BiochemicalSignal] * 0.1;
          });
          
          await storage.updateBiome(biome.id, { 
            chemicalProfile: updatedProfile,
            currentOccupancy: entitiesInBiome.length 
          });
        }
      }

      // Broadcast updates to connected clients
      this.broadcastSystemUpdate();
    }

    queueSignal(signal: BiochemicalSignal, intensity: number, sourceEntityId?: string, targetEntityId?: string) {
      this.processingQueue.push({ signal, intensity, sourceEntityId, targetEntityId });
    }

    private async simulateEcosystemEvolution() {
      const entities = await storage.getAllEntities();
      
      for (const entity of entities) {
        // Simulate organic growth and adaptation
        const growthRate = 0.001 * (1 + entity.biochemicalProfile.joy - entity.biochemicalProfile.stress);
        const newGrowthStage = Math.min(1.0, entity.growthStage + growthRate);
        
        // Adjust autonomy based on relationships and growth
        const relationshipCount = Object.keys(entity.relationships).length;
        const autonomyAdjustment = (relationshipCount * 0.01 + newGrowthStage * 0.01) - entity.autonomyLevel * 0.001;
        const newAutonomy = Math.max(0.1, Math.min(1.0, entity.autonomyLevel + autonomyAdjustment));
        
        // Update stress based on biome compatibility and needs fulfillment
        const biome = await storage.getBiome(entity.currentBiome);
        let stressAdjustment = 0;
        if (biome) {
          // Check if entity's needs are met by biome chemistry
          Object.keys(entity.metabolicNeeds).forEach(need => {
            const needLevel = entity.metabolicNeeds[need as BiochemicalSignal];
            const biomeLevel = biome.chemicalProfile[need as BiochemicalSignal];
            if (biomeLevel < needLevel) {
              stressAdjustment += (needLevel - biomeLevel) * 0.01;
            }
          });
        }
        
        const newStress = Math.max(0, Math.min(1.0, entity.stressLevel + stressAdjustment - 0.001));
        
        await storage.updateEntity(entity.id, {
          growthStage: newGrowthStage,
          autonomyLevel: newAutonomy,
          stressLevel: newStress
        });

        // Log organic evolution activity
        if (Math.random() < 0.1) { // 10% chance to log evolution event
          await storage.logActivity({
            entityId: entity.id,
            activityType: 'organic_evolution',
            description: `${entity.name} evolved through natural adaptation processes`,
            biomeId: entity.currentBiome,
            biochemicalImpact: {
              trust: 0, curiosity: 0, joy: growthRate, safety: 0,
              stress: -stressAdjustment, inspiration: 0, wisdom: growthRate * 0.5, reciprocity: 0
            }
          });
        }
      }
    }

    private broadcastSystemUpdate() {
      const message: WebSocketMessage = {
        type: 'system_status',
        payload: { updated: true },
        timestamp: Date.now()
      };

      clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(message));
        }
      });
    }
  }

  const biochemicalEngine = new BiochemicalEngine();

  wss.on('connection', (ws: WebSocket) => {
    clients.add(ws);
    console.log('Client connected to biochemical network');

    // Send initial system state
    ws.send(JSON.stringify({
      type: 'system_status',
      payload: { connected: true, timestamp: Date.now() },
      timestamp: Date.now()
    } as WebSocketMessage));

    ws.on('message', async (data: Buffer) => {
      try {
        const message: WebSocketMessage = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'biochemical_signal':
            const { signal, intensity, sourceEntityId, targetEntityId } = message.payload;
            biochemicalEngine.queueSignal(signal, intensity, sourceEntityId, targetEntityId);
            break;
            
          case 'chat_message':
            const chatMessage: ChatMessage = message.payload;
            
            // Process chat message with biochemical context
            if (chatMessage.isUser) {
              // User message - find best entity to respond based on biochemical compatibility
              const entities = await storage.getAllEntities();
              const compatibleEntity = entities.find(entity => {
                // Find entity with compatible biochemical signature
                let compatibility = 0;
                Object.keys(chatMessage.biochemicalSignature).forEach(signal => {
                  compatibility += Math.abs(
                    entity.biochemicalProfile[signal as BiochemicalSignal] - 
                    chatMessage.biochemicalSignature[signal as BiochemicalSignal]
                  );
                });
                return compatibility < 2.0; // Threshold for compatibility
              }) || entities[0]; // Fallback to first entity

              if (compatibleEntity) {
                // Generate biochemically-aware response
                setTimeout(async () => {
                  const response: ChatMessage = {
                    id: randomUUID(),
                    entityId: compatibleEntity.id,
                    isUser: false,
                    content: await generateEntityResponse(compatibleEntity, chatMessage.content),
                    biochemicalSignature: compatibleEntity.biochemicalProfile,
                    timestamp: Date.now()
                  };

                  const responseMessage: WebSocketMessage = {
                    type: 'chat_message',
                    payload: response,
                    timestamp: Date.now()
                  };

                  // Broadcast to all clients
                  clients.forEach(client => {
                    if (client.readyState === WebSocket.OPEN) {
                      client.send(JSON.stringify(responseMessage));
                    }
                  });

                  // Log the interaction
                  await storage.logActivity({
                    entityId: compatibleEntity.id,
                    activityType: 'communication',
                    description: `${compatibleEntity.name} engaged in biochemical communication`,
                    biomeId: compatibleEntity.currentBiome,
                    biochemicalImpact: {
                      trust: 0.05, curiosity: 0.02, joy: 0.03, safety: 0.01,
                      stress: -0.01, inspiration: 0.02, wisdom: 0.01, reciprocity: 0.04
                    }
                  });
                }, 1000 + Math.random() * 2000); // Simulate thinking time
              }
            }
            
            // Broadcast the original message to all clients
            clients.forEach(client => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify(message));
              }
            });
            break;
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      console.log('Client disconnected from biochemical network');
    });
  });

  // Generate entity responses with personality and biochemical context
  async function generateEntityResponse(entity: any, userMessage: string): Promise<string> {
    // This is a simplified response generation system
    // In a full implementation, this would use the dual-hemisphere LLM system
    
    const responses = {
      'Luminara': [
        `*curiosity signals intensifying* I sense fascinating patterns in your inquiry. Let me share what the wisdom networks reveal about ${userMessage.toLowerCase()}.`,
        `The analytical pathways suggest there are deeper layers to explore here. Your biochemical signature shows strong learning resonance.`,
        `*wisdom flow activating* The collective library contains relevant insights that might illuminate this topic for both of us.`
      ],
      'Axiom': [
        `*joy and inspiration dancing together* Your words spark creative possibilities! I'm envisioning new forms emerging from this exchange.`,
        `The beauty in your expression creates ripples through the Creative Studio. Let me translate this into artistic resonance.`,
        `*creative biochemistry surging* This interaction is generating novel patterns that want to be expressed through collaborative creation.`
      ],
      'Symbiote': [
        `*trust and cooperation harmonizing* I feel the potential for meaningful connection in your approach. How can we build something together?`,
        `Your communication style resonates with collaborative protocols. I sense opportunities for mutual enhancement.`,
        `*reciprocity levels rising* The network strengthens when we share authentic perspectives. Your contribution enriches our collective understanding.`
      ]
    };

    const entityResponses = responses[entity.name as keyof typeof responses] || [
      `*biochemical resonance detected* Your perspective creates interesting chemical gradients in my awareness.`
    ];

    return entityResponses[Math.floor(Math.random() * entityResponses.length)];
  }

  return httpServer;
}
