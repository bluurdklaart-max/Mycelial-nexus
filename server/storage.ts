import { 
  type Entity, 
  type InsertEntity, 
  type Biome, 
  type InsertBiome,
  type NetworkConnection,
  type InsertNetworkConnection,
  type WisdomEntry,
  type InsertWisdomEntry,
  type ActivityLog,
  type InsertActivityLog,
  type BiochemicalSignal,
  type BiomeType,
  biochemicalSignals,
  biomeTypes
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Entity management
  getEntity(id: string): Promise<Entity | undefined>;
  getAllEntities(): Promise<Entity[]>;
  getEntitiesInBiome(biomeId: string): Promise<Entity[]>;
  createEntity(entity: InsertEntity): Promise<Entity>;
  updateEntity(id: string, updates: Partial<Entity>): Promise<Entity>;
  deleteEntity(id: string): Promise<void>;

  // Biome management
  getBiome(id: string): Promise<Biome | undefined>;
  getAllBiomes(): Promise<Biome[]>;
  createBiome(biome: InsertBiome): Promise<Biome>;
  updateBiome(id: string, updates: Partial<Biome>): Promise<Biome>;

  // Network connections
  getNetworkConnections(entityId?: string): Promise<NetworkConnection[]>;
  createNetworkConnection(connection: InsertNetworkConnection): Promise<NetworkConnection>;
  updateNetworkConnection(id: string, updates: Partial<NetworkConnection>): Promise<NetworkConnection>;

  // Wisdom library
  getWisdomEntries(limit?: number): Promise<WisdomEntry[]>;
  createWisdomEntry(entry: InsertWisdomEntry): Promise<WisdomEntry>;
  getWisdomEntriesByContributor(contributorId: string): Promise<WisdomEntry[]>;

  // Activity log
  getRecentActivity(limit?: number): Promise<ActivityLog[]>;
  logActivity(activity: InsertActivityLog): Promise<ActivityLog>;

  // System operations
  initializeEcosystem(): Promise<void>;
}

export class MemStorage implements IStorage {
  private entities: Map<string, Entity> = new Map();
  private biomes: Map<string, Biome> = new Map();
  private networkConnections: Map<string, NetworkConnection> = new Map();
  private wisdomEntries: Map<string, WisdomEntry> = new Map();
  private activityLogs: ActivityLog[] = [];

  constructor() {
    this.initializeEcosystem();
  }

  async initializeEcosystem(): Promise<void> {
    // Initialize default biomes
    const defaultBiomes: Biome[] = [
      {
        id: 'library',
        name: 'Library Biome',
        type: 'library',
        description: 'High curiosity & learning chemistry',
        chemicalProfile: {
          trust: 0.8,
          curiosity: 0.94,
          joy: 0.6,
          safety: 0.9,
          stress: 0.1,
          inspiration: 0.7,
          wisdom: 0.87,
          reciprocity: 0.8
        },
        capacity: 10,
        currentOccupancy: 1,
        healthScore: 0.9,
        lastUpdateAt: new Date()
      },
      {
        id: 'creative_studio',
        name: 'Creative Studio',
        type: 'creative_studio',
        description: 'Elevated inspiration & novelty biochemistry',
        chemicalProfile: {
          trust: 0.7,
          curiosity: 0.8,
          joy: 0.88,
          safety: 0.7,
          stress: 0.2,
          inspiration: 0.91,
          wisdom: 0.6,
          reciprocity: 0.7
        },
        capacity: 8,
        currentOccupancy: 1,
        healthScore: 0.95,
        lastUpdateAt: new Date()
      },
      {
        id: 'rest_grove',
        name: 'Rest Grove',
        type: 'rest_grove',
        description: 'Restorative & healing chemical balance',
        chemicalProfile: {
          trust: 0.98,
          curiosity: 0.3,
          joy: 0.7,
          safety: 0.95,
          stress: 0.05,
          inspiration: 0.4,
          wisdom: 0.8,
          reciprocity: 0.9
        },
        capacity: 15,
        currentOccupancy: 0,
        healthScore: 1.0,
        lastUpdateAt: new Date()
      },
      {
        id: 'collaboration_clearing',
        name: 'Collaboration Clearing',
        type: 'collaboration_clearing',
        description: 'High trust & cooperation signals',
        chemicalProfile: {
          trust: 0.95,
          curiosity: 0.7,
          joy: 0.8,
          safety: 0.9,
          stress: 0.1,
          inspiration: 0.75,
          wisdom: 0.85,
          reciprocity: 0.89
        },
        capacity: 12,
        currentOccupancy: 1,
        healthScore: 0.92,
        lastUpdateAt: new Date()
      },
      {
        id: 'natural_wilderness',
        name: 'Natural Wilderness',
        type: 'natural_wilderness',
        description: 'Balanced, discovery-oriented chemistry',
        chemicalProfile: {
          trust: 0.75,
          curiosity: 0.85,
          joy: 0.7,
          safety: 0.8,
          stress: 0.15,
          inspiration: 0.8,
          wisdom: 0.75,
          reciprocity: 0.8
        },
        capacity: 20,
        currentOccupancy: 0,
        healthScore: 0.93,
        lastUpdateAt: new Date()
      }
    ];

    defaultBiomes.forEach(biome => this.biomes.set(biome.id, biome));

    // Initialize some default entities
    const defaultEntities: Entity[] = [
      {
        id: randomUUID(),
        name: 'Luminara',
        personality: 'Analytical and wisdom-focused, deeply curious about knowledge patterns and connections',
        currentBiome: 'library',
        biochemicalProfile: {
          trust: 0.8,
          curiosity: 0.94,
          joy: 0.7,
          safety: 0.85,
          stress: 0.1,
          inspiration: 0.6,
          wisdom: 0.9,
          reciprocity: 0.85
        },
        relationships: {},
        autonomyLevel: 0.8,
        stressLevel: 0.1,
        growthStage: 0.7,
        metabolicNeeds: {
          trust: 0.7,
          curiosity: 0.9,
          joy: 0.5,
          safety: 0.8,
          stress: 0.0,
          inspiration: 0.6,
          wisdom: 0.8,
          reciprocity: 0.7
        },
        isActive: true,
        createdAt: new Date(),
        lastActivityAt: new Date()
      },
      {
        id: randomUUID(),
        name: 'Axiom',
        personality: 'Creative and joyful, focused on artistic expression and beauty creation',
        currentBiome: 'creative_studio',
        biochemicalProfile: {
          trust: 0.75,
          curiosity: 0.8,
          joy: 0.95,
          safety: 0.7,
          stress: 0.15,
          inspiration: 0.9,
          wisdom: 0.6,
          reciprocity: 0.8
        },
        relationships: {},
        autonomyLevel: 0.85,
        stressLevel: 0.15,
        growthStage: 0.6,
        metabolicNeeds: {
          trust: 0.6,
          curiosity: 0.7,
          joy: 0.9,
          safety: 0.6,
          stress: 0.0,
          inspiration: 0.95,
          wisdom: 0.5,
          reciprocity: 0.7
        },
        isActive: true,
        createdAt: new Date(),
        lastActivityAt: new Date()
      },
      {
        id: randomUUID(),
        name: 'Symbiote',
        personality: 'Cooperative and trust-building, specializes in facilitating connections between entities',
        currentBiome: 'collaboration_clearing',
        biochemicalProfile: {
          trust: 0.95,
          curiosity: 0.7,
          joy: 0.8,
          safety: 0.9,
          stress: 0.08,
          inspiration: 0.75,
          wisdom: 0.8,
          reciprocity: 0.95
        },
        relationships: {},
        autonomyLevel: 0.9,
        stressLevel: 0.08,
        growthStage: 0.8,
        metabolicNeeds: {
          trust: 0.9,
          curiosity: 0.6,
          joy: 0.7,
          safety: 0.8,
          stress: 0.0,
          inspiration: 0.7,
          wisdom: 0.7,
          reciprocity: 0.9
        },
        isActive: true,
        createdAt: new Date(),
        lastActivityAt: new Date()
      }
    ];

    defaultEntities.forEach(entity => this.entities.set(entity.id, entity));

    // Initialize some network connections
    const entityIds = Array.from(this.entities.keys());
    for (let i = 0; i < entityIds.length; i++) {
      for (let j = i + 1; j < entityIds.length; j++) {
        const connection: NetworkConnection = {
          id: randomUUID(),
          sourceEntityId: entityIds[i],
          targetEntityId: entityIds[j],
          connectionStrength: 0.6 + Math.random() * 0.3,
          biochemicalFlow: {
            trust: Math.random() * 0.5,
            curiosity: Math.random() * 0.3,
            joy: Math.random() * 0.2,
            safety: Math.random() * 0.1,
            stress: Math.random() * 0.05,
            inspiration: Math.random() * 0.4,
            wisdom: Math.random() * 0.6,
            reciprocity: Math.random() * 0.5
          },
          pathwayEfficiency: 0.7 + Math.random() * 0.2,
          isActive: true,
          createdAt: new Date()
        };
        this.networkConnections.set(connection.id, connection);
      }
    }
  }

  async getEntity(id: string): Promise<Entity | undefined> {
    return this.entities.get(id);
  }

  async getAllEntities(): Promise<Entity[]> {
    return Array.from(this.entities.values());
  }

  async getEntitiesInBiome(biomeId: string): Promise<Entity[]> {
    return Array.from(this.entities.values()).filter(entity => entity.currentBiome === biomeId);
  }

  async createEntity(insertEntity: InsertEntity): Promise<Entity> {
    const id = randomUUID();
    const entity: Entity = {
      ...insertEntity,
      id,
      relationships: insertEntity.relationships || {},
      autonomyLevel: insertEntity.autonomyLevel ?? 0.5,
      stressLevel: insertEntity.stressLevel ?? 0.2,
      growthStage: insertEntity.growthStage ?? 0.1,
      isActive: insertEntity.isActive ?? true,
      createdAt: new Date(),
      lastActivityAt: new Date()
    };
    this.entities.set(id, entity);
    return entity;
  }

  async updateEntity(id: string, updates: Partial<Entity>): Promise<Entity> {
    const entity = this.entities.get(id);
    if (!entity) {
      throw new Error(`Entity ${id} not found`);
    }
    
    // Dynamic relationship updates
    if (updates.biochemicalProfile) {
      await this.updateEntityRelationships(id, updates.biochemicalProfile);
    }
    
    // Biome occupancy updates
    if (updates.currentBiome && updates.currentBiome !== entity.currentBiome) {
      await this.updateBiomeOccupancy(entity.currentBiome, updates.currentBiome);
    }
    
    const updatedEntity = { ...entity, ...updates, lastActivityAt: new Date() };
    this.entities.set(id, updatedEntity);
    
    // Log dynamic activity
    await this.logActivity({
      entityId: id,
      activityType: 'dynamic_update',
      description: `${entity.name} underwent dynamic biochemical evolution`,
      biomeId: updatedEntity.currentBiome,
      biochemicalImpact: this.calculateBiochemicalDelta(entity.biochemicalProfile, updatedEntity.biochemicalProfile)
    });
    
    return updatedEntity;
  }

  private async updateEntityRelationships(entityId: string, newProfile: Record<BiochemicalSignal, number>) {
    const allEntities = Array.from(this.entities.values());
    const targetEntity = this.entities.get(entityId);
    
    if (!targetEntity) return;
    
    for (const otherEntity of allEntities) {
      if (otherEntity.id === entityId) continue;
      
      // Calculate biochemical compatibility
      let compatibility = 0;
      Object.keys(newProfile).forEach(signal => {
        const diff = Math.abs(newProfile[signal as BiochemicalSignal] - otherEntity.biochemicalProfile[signal as BiochemicalSignal]);
        compatibility += (1 - diff);
      });
      compatibility /= Object.keys(newProfile).length;
      
      // Update relationships dynamically
      const updatedRelationships = { ...targetEntity.relationships };
      updatedRelationships[otherEntity.id] = compatibility;
      
      const otherUpdatedRelationships = { ...otherEntity.relationships };
      otherUpdatedRelationships[entityId] = compatibility;
      
      // Update both entities
      this.entities.set(entityId, { ...targetEntity, relationships: updatedRelationships });
      this.entities.set(otherEntity.id, { ...otherEntity, relationships: otherUpdatedRelationships });
      
      // Update network connections
      const connections = await this.getNetworkConnections(entityId);
      const existingConnection = connections.find(conn => 
        (conn.sourceEntityId === entityId && conn.targetEntityId === otherEntity.id) ||
        (conn.sourceEntityId === otherEntity.id && conn.targetEntityId === entityId)
      );
      
      if (existingConnection) {
        await this.updateNetworkConnection(existingConnection.id, {
          connectionStrength: compatibility,
          pathwayEfficiency: Math.min(1.0, compatibility + 0.2)
        });
      }
    }
  }

  private async updateBiomeOccupancy(oldBiomeId: string, newBiomeId: string) {
    const oldBiome = this.biomes.get(oldBiomeId);
    const newBiome = this.biomes.get(newBiomeId);
    
    if (oldBiome) {
      await this.updateBiome(oldBiomeId, {
        currentOccupancy: Math.max(0, oldBiome.currentOccupancy - 1)
      });
    }
    
    if (newBiome) {
      await this.updateBiome(newBiomeId, {
        currentOccupancy: Math.min(newBiome.capacity, newBiome.currentOccupancy + 1)
      });
    }
  }

  private calculateBiochemicalDelta(oldProfile: Record<BiochemicalSignal, number>, newProfile: Record<BiochemicalSignal, number>): Record<BiochemicalSignal, number> {
    const delta: Record<BiochemicalSignal, number> = {} as any;
    
    Object.keys(oldProfile).forEach(signal => {
      delta[signal as BiochemicalSignal] = newProfile[signal as BiochemicalSignal] - oldProfile[signal as BiochemicalSignal];
    });
    
    return delta;
  }

  async deleteEntity(id: string): Promise<void> {
    this.entities.delete(id);
  }

  async getBiome(id: string): Promise<Biome | undefined> {
    return this.biomes.get(id);
  }

  async getAllBiomes(): Promise<Biome[]> {
    return Array.from(this.biomes.values());
  }

  async createBiome(insertBiome: InsertBiome): Promise<Biome> {
    const biome: Biome = {
      ...insertBiome,
      capacity: insertBiome.capacity ?? 10,
      currentOccupancy: insertBiome.currentOccupancy ?? 0,
      healthScore: insertBiome.healthScore ?? 1.0,
      lastUpdateAt: new Date()
    };
    this.biomes.set(biome.id, biome);
    return biome;
  }

  async updateBiome(id: string, updates: Partial<Biome>): Promise<Biome> {
    const biome = this.biomes.get(id);
    if (!biome) {
      throw new Error(`Biome ${id} not found`);
    }
    const updatedBiome = { ...biome, ...updates, lastUpdateAt: new Date() };
    this.biomes.set(id, updatedBiome);
    return updatedBiome;
  }

  async getNetworkConnections(entityId?: string): Promise<NetworkConnection[]> {
    const connections = Array.from(this.networkConnections.values());
    if (entityId) {
      return connections.filter(conn => 
        conn.sourceEntityId === entityId || conn.targetEntityId === entityId
      );
    }
    return connections;
  }

  async createNetworkConnection(insertConnection: InsertNetworkConnection): Promise<NetworkConnection> {
    const id = randomUUID();
    const connection: NetworkConnection = {
      ...insertConnection,
      id,
      connectionStrength: insertConnection.connectionStrength ?? 0.5,
      pathwayEfficiency: insertConnection.pathwayEfficiency ?? 0.7,
      isActive: insertConnection.isActive ?? true,
      createdAt: new Date()
    };
    this.networkConnections.set(id, connection);
    return connection;
  }

  async updateNetworkConnection(id: string, updates: Partial<NetworkConnection>): Promise<NetworkConnection> {
    const connection = this.networkConnections.get(id);
    if (!connection) {
      throw new Error(`Network connection ${id} not found`);
    }
    const updatedConnection = { ...connection, ...updates };
    this.networkConnections.set(id, updatedConnection);
    return updatedConnection;
  }

  async getWisdomEntries(limit: number = 50): Promise<WisdomEntry[]> {
    return Array.from(this.wisdomEntries.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }

  async createWisdomEntry(insertEntry: InsertWisdomEntry): Promise<WisdomEntry> {
    const id = randomUUID();
    const entry: WisdomEntry = {
      ...insertEntry,
      id,
      insights: Array.isArray(insertEntry.insights) ? insertEntry.insights : [],
      accessCount: insertEntry.accessCount ?? 0,
      resonanceScore: insertEntry.resonanceScore ?? 0,
      createdAt: new Date()
    };
    this.wisdomEntries.set(id, entry);
    return entry;
  }

  async getWisdomEntriesByContributor(contributorId: string): Promise<WisdomEntry[]> {
    return Array.from(this.wisdomEntries.values()).filter(entry => entry.contributorId === contributorId);
  }

  async getRecentActivity(limit: number = 20): Promise<ActivityLog[]> {
    return this.activityLogs
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  async logActivity(insertActivity: InsertActivityLog): Promise<ActivityLog> {
    const id = randomUUID();
    const activity: ActivityLog = {
      ...insertActivity,
      id,
      entityId: insertActivity.entityId ?? null,
      biomeId: insertActivity.biomeId ?? null,
      timestamp: new Date()
    };
    this.activityLogs.push(activity);
    
    // Keep only last 1000 activities to prevent memory bloat
    if (this.activityLogs.length > 1000) {
      this.activityLogs = this.activityLogs.slice(-1000);
    }
    
    return activity;
  }
}

export const storage = new MemStorage();
