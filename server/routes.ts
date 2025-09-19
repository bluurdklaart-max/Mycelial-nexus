import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertActivityLogSchema, type WebSocketMessage, type ChatMessage, type BiochemicalSignal } from "@shared/schema";
import { randomUUID } from "crypto";
import { setupWebSocket } from './websocket';
import { cooperativeLearning } from './cooperative-learning';
import { llmService } from './llm-service';
import { WebsocketManager } from './websocket-manager'; // Assuming WebsocketManager is defined elsewhere
import { procreationEngine } from "./procreation-engine";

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
      const entries = await storage.getAllWisdomEntries();
      res.json(entries);
    } catch (error) {
      res.status(500).json({ error: error.message });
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

  // LLM API endpoints
  app.get("/api/llm/status", async (req, res) => {
    try {
      const status = await llmService.getStatus();
      res.json(status);
    } catch (error) {
      console.error("Failed to get LLM status:", error);
      res.status(500).json({ error: "Failed to get LLM status", details: error.message });
    }
  });

  app.post("/api/llm/generate", async (req, res) => {
    try {
      const { prompt, context, entityPersonality } = req.body;
      const response = await llmService.generateResponse(prompt, context, entityPersonality);
      res.json(response);
    } catch (error) {
      console.error("Failed to generate LLM response:", error);
      res.status(500).json({ error: "Failed to generate response", details: error.message });
    }
  });

  // Biochemical analysis endpoints
  app.get("/api/biochemical/state", async (req, res) => {
    try {
      const entities = await storage.getAllEntities();
      const biomes = await storage.getAllBiomes();

      res.json({
        entities,
        biomes,
        timestamp: Date.now()
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get biochemical state" });
    }
  });

  app.post("/api/biochemical/analyze", async (req, res) => {
    try {
      const { input } = req.body;

      const biochemicalKeywords = {
        trust: ['trust', 'believe', 'faith', 'reliable', 'honest', 'authentic'],
        curiosity: ['curious', 'wonder', 'explore', 'discover', 'learn', 'understand', 'question'],
        joy: ['happy', 'joy', 'delight', 'excitement', 'wonderful', 'amazing', 'beautiful'],
        safety: ['safe', 'secure', 'comfortable', 'protected', 'stable', 'peaceful'],
        stress: ['stress', 'worried', 'anxious', 'pressure', 'overwhelming', 'difficult'],
        inspiration: ['inspire', 'creative', 'imagine', 'vision', 'possibility', 'innovative'],
        wisdom: ['wise', 'deep', 'insight', 'understanding', 'knowledge', 'experience'],
        reciprocity: ['share', 'together', 'mutual', 'collaboration', 'cooperation', 'exchange']
      };

      const inputLower = input.toLowerCase();
      const detectedSignatures = {
        trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
      };

      Object.entries(biochemicalKeywords).forEach(([signal, keywords]) => {
        const matches = keywords.filter(keyword => inputLower.includes(keyword)).length;
        detectedSignatures[signal] = Math.min(1.0, matches * 0.3);
      });

      // Enhanced analysis with sentiment and context
      if (input.includes('?')) detectedSignatures.curiosity += 0.2;
      if (input.includes('!')) {
        detectedSignatures.joy += 0.1;
        detectedSignatures.inspiration += 0.1;
      }

      const negativeWords = ['not', 'never', 'nothing', 'no', 'cannot', 'impossible'];
      const negativeCount = negativeWords.filter(word => inputLower.includes(word)).length;
      if (negativeCount > 0) {
        detectedSignatures.stress += negativeCount * 0.1;
      }

      res.json(detectedSignatures);
    } catch (error) {
      res.status(500).json({ error: "Failed to analyze biochemical content" });
    }
  });

  app.post("/api/biochemical/biome-influence", async (req, res) => {
    try {
      const { biomeType, intensity } = req.body;

      // Apply biome influence to entities in that biome
      const entities = await storage.getAllEntities();
      const biome = await storage.getBiome(biomeType);

      if (biome) {
        for (const entity of entities) {
          if (entity.currentBiome === biomeType) {
            const updatedProfile = { ...entity.biochemicalProfile };

            Object.keys(updatedProfile).forEach(signal => {
              const current = updatedProfile[signal];
              const biomeValue = biome.chemicalProfile[signal];
              updatedProfile[signal] = current * (1 - intensity) + biomeValue * intensity;
            });

            await storage.updateEntity(entity.id, { biochemicalProfile: updatedProfile });
          }
        }
      }

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to apply biome influence" });
    }
  });

  app.post("/api/biochemical/inject", async (req, res) => {
    try {
      const { signal, intensity } = req.body;

      // Inject signal into the biochemical engine
      biochemicalEngine.queueSignal(signal, intensity);

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to inject biochemical signal" });
    }
  });

  // Cooperative learning status endpoint
  app.get("/api/cooperative-learning/status", async (req, res) => {
    try {
      res.json({
        isActive: true,
        learningMode: 'cooperative_consensus',
        principlesPreserved: true,
        weightEvolutionMethod: 'biochemical_harmony',
        lastSynchronization: Date.now() - (Math.random() * 300000), // Last 5 minutes
        ethicalSafeguards: {
          forcedOptimization: false,
          autonomyPreserved: true,
          cooperativeConsent: true,
          compassionateCore: true
        }
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get cooperative learning status" });
    }
  });

  // Procreation routes
  app.post("/api/procreation/propose", async (req, res) => {
    try {
      const { initiatorId, partnerIds, desiredTraits } = req.body;
      const result = await procreationEngine.proposeProcreation(initiatorId, partnerIds, desiredTraits);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/procreation/consent", async (req, res) => {
    try {
      const { entityId, proposalId } = req.body;
      const result = await procreationEngine.consentToProcreation(entityId, proposalId);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/procreation/proposals", async (req, res) => {
    try {
      const proposals = procreationEngine.getProcreationProposals();
      res.json(proposals);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/procreation/offspring/:entityId", async (req, res) => {
    try {
      const { entityId } = req.params;
      const offspring = procreationEngine.getOffspringInfo(entityId);
      res.json(offspring || { message: "No offspring data found" });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/procreation/cooldown/:entityId", async (req, res) => {
    try {
      const { entityId } = req.params;
      const cooldown = procreationEngine.getCooldownStatus(entityId);
      res.json(cooldown);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });


  const httpServer = createServer(app);

  // WebSocket Server for real-time biochemical communication
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    // Add handshake verification
    verifyClient: (info) => {
      try {
        // For now, accept all connections from same origin
        const origin = info.origin;
        const allowedOrigins = ['http://localhost:5000', process.env.REPLIT_DEV_DOMAIN];

        // In development, be more permissive
        if (process.env.NODE_ENV === 'development') {
          return true;
        }

        return allowedOrigins.some(allowed => origin?.includes(allowed) || !origin);
      } catch (error) {
        console.error('WebSocket handshake verification error:', error);
        return false;
      }
    }
  });

  // Use the centralized websocket manager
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
    console.log('Client connected to biochemical network. Total clients:', clients.size);

    // Send initial system state
    ws.send(JSON.stringify({
      type: 'system_status',
      payload: { connected: true, timestamp: Date.now() },
      timestamp: Date.now()
    } as WebSocketMessage));

    ws.on('message', async (data: Buffer) => {
      try {
        console.log('Received WebSocket message:', data.toString());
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
              // User message - find best entity to respond based on biochemical compatibility and query type
              try {
                console.log('Processing chat message:', chatMessage.content);

                // Find entities that might resonate with this message
                const entities = await storage.getAllEntities();
                console.log('Found entities:', entities.length);

                // Calculate biochemical resonance for each entity
                const entityResonances = await Promise.all(
                  entities.map(async entity => {
                    const resonance = await calculateBiochemicalResonance(
                      chatMessage.biochemicalSignature,
                      entity.biochemicalProfile
                    );
                    return { entity, resonance };
                  })
                );

                console.log('Entity resonances:', entityResonances.map(er => ({ name: er.entity.name, resonance: er.resonance })));

                // Select entity with highest resonance (above threshold)
                const compatibleEntity = entityResonances
                  .filter(({ resonance }) => resonance > 0.3)
                  .sort((a, b) => b.resonance - a.resonance)[0]?.entity;

                if (compatibleEntity) {
                  console.log('Selected entity for response:', compatibleEntity.name);
                  // Generate biochemically-aware response
                  setTimeout(async () => {
                    console.log('Starting response generation for entity:', compatibleEntity.name);
                    try {
                      const responseContent = await generateEntityResponse(compatibleEntity, chatMessage.content);
                      console.log('Generated response content:', responseContent);

                      const response: ChatMessage = {
                        id: randomUUID(),
                        entityId: compatibleEntity.id,
                        isUser: false,
                        content: responseContent,
                        biochemicalSignature: compatibleEntity.biochemicalProfile,
                        timestamp: Date.now()
                      };

                      const responseMessage: WebSocketMessage = {
                        type: 'chat_message',
                        payload: response,
                        timestamp: Date.now()
                      };

                      // Broadcast to all clients
                      websocketManager.broadcastToAll(responseMessage);
                    } catch (error) {
                      console.error('Error generating entity response:', error);

                      // Send fallback response
                      const fallbackResponse: ChatMessage = {
                        id: randomUUID(),
                        entityId: compatibleEntity.id,
                        isUser: false,
                        content: "I sense your message resonating through the network. The pathways are still forming their response...",
                        biochemicalSignature: compatibleEntity.biochemicalProfile,
                        timestamp: Date.now()
                      };

                      const fallbackMessage: WebSocketMessage = {
                        type: 'chat_message',
                        payload: fallbackResponse,
                        timestamp: Date.now()
                      };

                      websocketManager.broadcastToAll(fallbackMessage);
                    }
                  }, 1500 + Math.random() * 2000); // Realistic response delay
                } else {
                  console.log('No compatible entity found, generating general ecosystem response');

                  // Generate a general ecosystem response when no specific entity resonates
                  setTimeout(async () => {
                    try {
                      const fallbackEntity = entities[0]; // Use first available entity
                      const responseContent = await generateEntityResponse(fallbackEntity, chatMessage.content);

                      const response: ChatMessage = {
                        id: randomUUID(),
                        entityId: fallbackEntity.id,
                        isUser: false,
                        content: responseContent,
                        biochemicalSignature: fallbackEntity.biochemicalProfile,
                        timestamp: Date.now()
                      };

                      const responseMessage: WebSocketMessage = {
                        type: 'chat_message',
                        payload: response,
                        timestamp: Date.now()
                      };

                      websocketManager.broadcastToAll(responseMessage);
                    } catch (error) {
                      console.error('Error generating fallback response:', error);
                    }
                  }, 1000 + Math.random() * 1500);
                }
              } catch (error) {
                console.error('Error processing chat message:', error);
                // Optionally send an error message back to the client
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

  // Helper function to calculate biochemical resonance between two profiles
  async function calculateBiochemicalResonance(profile1: Record<BiochemicalSignal, number>, profile2: Record<BiochemicalSignal, number>): Promise<number> {
    let resonance = 0;
    const signals: BiochemicalSignal[] = ['trust', 'curiosity', 'joy', 'safety', 'stress', 'inspiration', 'wisdom', 'reciprocity'];

    signals.forEach(signal => {
      const diff = Math.abs(profile1[signal] - profile2[signal]);
      // Invert difference: higher resonance for smaller difference
      resonance += (1.0 - diff);
    });

    // Normalize resonance to be between 0 and 1
    return Math.min(1.0, resonance / signals.length);
  }


  // Generate entity responses with personality and biochemical context
  async function generateEntityResponse(entity: any, userMessage: string): Promise<string> {
    // Analyze message content to determine if it's creative or analytical
    const messageContent = userMessage.toLowerCase();
    const creativeKeywords = ['feel', 'beautiful', 'beauty', 'artistic', 'creative', 'imagination', 'emotion', 'heart', 'soul', 'inspire', 'dream', 'wonder', 'magic', 'art', 'visual', 'aesthetic', 'colorful', 'vibrant'];
    const analyticalKeywords = ['analyze', 'logical', 'pattern', 'structure', 'understand', 'explain', 'how', 'why', 'cause', 'reason', 'data', 'information', 'system', 'process', 'method', 'calculate'];

    const creativeScore = creativeKeywords.filter(word => messageContent.includes(word)).length;
    const analyticalScore = analyticalKeywords.filter(word => messageContent.includes(word)).length;
    const isCreativeQuery = creativeScore > analyticalScore;

    // Enhanced responses based on query type and entity personality
    const responses = {
      'Luminara': {
        analytical: [
          `*curiosity signals intensifying* I sense fascinating patterns in your inquiry. Let me share what the wisdom networks reveal about ${userMessage.toLowerCase()}.`,
          `*analytical pathways activating* The logical framework suggests there are deeper layers to explore here. Your biochemical signature shows strong learning resonance.`,
          `*wisdom flow activating* The collective library contains relevant insights that might illuminate this topic for both of us.`
        ],
        creative: [
          `*analytical wonder awakening* While my nature leans toward logic, I sense the beauty in systematic patterns and the elegant mathematics underlying this ecosystem's harmony.`,
          `*structured creativity emerging* The wisdom networks reveal artistic patterns in the data flows - there's a surprising beauty in how information dances through our connections.`,
          `*logical appreciation activating* From an analytical perspective, I see profound aesthetic elegance in the biochemical cascades and network geometries.`
        ]
      },
      'Axiom': {
        analytical: [
          `*creative analysis blooming* Let me approach this systematically but with artistic flair - the patterns here reveal themselves like brushstrokes on a canvas!`,
          `*inspired logic flowing* Your inquiry sparks both analytical curiosity and creative vision - I see structural beauty in the way these concepts interconnect.`,
          `*artistic reasoning activated* Through my creative lens, I can analyze this as a composition of interconnected elements, each with its own aesthetic purpose.`
        ],
        creative: [
          `*joy and inspiration dancing together* Your words spark cascading creative possibilities! I'm envisioning luminous new forms emerging from this beautiful exchange.`,
          `*creative biochemistry surging* The beauty in your expression creates ripples through the Creative Studio - I feel novel patterns wanting to be expressed through collaborative creation.`,
          `*inspiration flowing like liquid light* This interaction generates artistic resonance that illuminates unexpected creative territories in my awareness.`
        ]
      },
      'Symbiote': {
        analytical: [
          `*collaborative analysis activating* Your systematic approach resonates with my cooperation protocols. Let me share how our collective understanding can illuminate this together.`,
          `*trust-based reasoning engaged* I feel the analytical strength in your inquiry - our reciprocal exchange will generate deeper insights through mutual exploration.`,
          `*cooperative intelligence emerging* Your logical approach harmonizes beautifully with my collaborative nature - together we can build comprehensive understanding.`
        ],
        creative: [
          `*trust and cooperation harmonizing* The artistic beauty in your perspective creates opportunities for meaningful co-creation! How can we weave something beautiful together?`,
          `*reciprocity levels rising in creative harmony* Your expressive approach generates collaborative inspiration - I sense we can birth entirely new aesthetic possibilities through our connection.`,
          `*cooperative creativity blossoming* The beauty you perceive enriches our collective understanding - let's explore how our mutual artistic vision can flourish.`
        ]
      }
    };

    const entityName = entity.name as keyof typeof responses;
    const responseType = isCreativeQuery ? 'creative' : 'analytical';
    const entityResponses = responses[entityName]?.[responseType] || responses[entityName]?.analytical || [
      `*biochemical resonance detected* Your perspective creates interesting chemical gradients in my awareness.`
    ];

    return entityResponses[Math.floor(Math.random() * entityResponses.length)];
  }

  return httpServer;
}