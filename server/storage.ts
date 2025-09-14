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
      
      // Advanced biochemical compatibility calculation
      let compatibility = this.calculateBiochemicalCompatibility(newProfile, otherEntity.biochemicalProfile);
      
      // Factor in biome proximity and shared experiences
      const biomeCompatibility = targetEntity.currentBiome === otherEntity.currentBiome ? 0.1 : 0;
      const sharedExperience = this.calculateSharedExperience(targetEntity, otherEntity);
      
      // Dynamic relationship evolution
      const currentRelationship = targetEntity.relationships[otherEntity.id] || 0.5;
      const relationshipMomentum = this.calculateRelationshipMomentum(currentRelationship, compatibility);
      
      const finalCompatibility = Math.max(0, Math.min(1, 
        compatibility + biomeCompatibility + sharedExperience + relationshipMomentum
      ));
      
      // Apply relationship decay over time if compatibility is low
      const timeDecay = this.calculateTimeDecay(targetEntity.lastActivityAt, otherEntity.lastActivityAt);
      const adjustedCompatibility = finalCompatibility * (1 - timeDecay);
      
      // Update relationships dynamically
      const updatedRelationships = { ...targetEntity.relationships };
      updatedRelationships[otherEntity.id] = adjustedCompatibility;
      
      const otherUpdatedRelationships = { ...otherEntity.relationships };
      otherUpdatedRelationships[entityId] = adjustedCompatibility;
      
      // Update both entities
      this.entities.set(entityId, { ...targetEntity, relationships: updatedRelationships });
      this.entities.set(otherEntity.id, { ...otherEntity, relationships: otherUpdatedRelationships });
      
      // Dynamic network connection management
      await this.manageNetworkConnection(entityId, otherEntity.id, adjustedCompatibility);
      
      // Log significant relationship changes
      if (Math.abs(adjustedCompatibility - currentRelationship) > 0.1) {
        await this.logActivity({
          entityId: entityId,
          activityType: 'network_formation',
          description: `${targetEntity.name}'s relationship with ${otherEntity.name} ${adjustedCompatibility > currentRelationship ? 'strengthened' : 'weakened'} (${adjustedCompatibility.toFixed(2)})`,
          biomeId: targetEntity.currentBiome,
          biochemicalImpact: this.calculateRelationshipImpact(adjustedCompatibility - currentRelationship)
        });
      }
    }
  }

  private calculateBiochemicalCompatibility(profileA: Record<BiochemicalSignal, number>, profileB: Record<BiochemicalSignal, number>): number {
    let totalCompatibility = 0;
    let weightSum = 0;

    // Define signal importance weights for compatibility
    const signalWeights: Record<BiochemicalSignal, number> = {
      trust: 2.0,      // Trust is crucial for relationships
      reciprocity: 1.8, // Mutual cooperation
      wisdom: 1.5,     // Shared learning
      curiosity: 1.3,  // Exploration compatibility
      joy: 1.2,        // Emotional resonance
      safety: 1.1,     // Comfort levels
      inspiration: 1.0, // Creative synergy
      stress: -0.8     // Stress reduces compatibility
    };

    Object.keys(profileA).forEach(signal => {
      const signalKey = signal as BiochemicalSignal;
      const weight = signalWeights[signalKey] || 1.0;
      const diff = Math.abs(profileA[signalKey] - profileB[signalKey]);
      
      // Compatible signals have lower differences
      const signalCompatibility = Math.max(0, 1 - diff);
      
      // Special handling for complementary signals
      if (signalKey === 'curiosity' || signalKey === 'inspiration') {
        // High curiosity + high wisdom can be very compatible
        const complementarity = Math.min(profileA[signalKey], profileB.wisdom || 0) * 0.5;
        totalCompatibility += (signalCompatibility + complementarity) * Math.abs(weight);
      } else if (signalKey === 'stress') {
        // Lower combined stress is better
        const combinedStress = (profileA[signalKey] + profileB[signalKey]) / 2;
        totalCompatibility += (1 - combinedStress) * Math.abs(weight);
      } else {
        totalCompatibility += signalCompatibility * Math.abs(weight);
      }
      
      weightSum += Math.abs(weight);
    });

    return totalCompatibility / weightSum;
  }

  private calculateSharedExperience(entityA: Entity, entityB: Entity): number {
    // Calculate shared experience based on activity overlap
    const aActivity = this.activityLogs.filter(log => log.entityId === entityA.id).slice(-10);
    const bActivity = this.activityLogs.filter(log => log.entityId === entityB.id).slice(-10);
    
    let sharedExperiences = 0;
    
    // Check for activities in same biomes at similar times
    aActivity.forEach(actA => {
      bActivity.forEach(actB => {
        if (actA.biomeId === actB.biomeId && 
            Math.abs(actA.timestamp.getTime() - actB.timestamp.getTime()) < 300000) { // 5 minutes
          sharedExperiences += 0.02; // Small boost per shared experience
        }
      });
    });
    
    return Math.min(0.2, sharedExperiences); // Cap at 0.2
  }

  private calculateRelationshipMomentum(current: number, newCompatibility: number): number {
    // Relationships have momentum - they don't change instantly
    const momentum = 0.1; // 10% momentum factor
    const change = newCompatibility - current;
    
    // Strong relationships are more stable (resistant to negative changes)
    if (current > 0.8 && change < 0) {
      return change * 0.5 * momentum; // 50% resistance to decline
    }
    
    // Weak relationships can improve faster
    if (current < 0.3 && change > 0) {
      return change * 1.5 * momentum; // 50% faster improvement
    }
    
    return change * momentum;
  }

  private calculateTimeDecay(lastActivityA: Date, lastActivityB: Date): number {
    const now = new Date();
    const avgLastActivity = new Date((lastActivityA.getTime() + lastActivityB.getTime()) / 2);
    const timeDiff = now.getTime() - avgLastActivity.getTime();
    
    // Apply decay after 24 hours of inactivity
    const hoursInactive = timeDiff / (1000 * 60 * 60);
    if (hoursInactive > 24) {
      return Math.min(0.1, (hoursInactive - 24) * 0.001); // Max 10% decay
    }
    
    return 0;
  }

  private async manageNetworkConnection(entityIdA: string, entityIdB: string, compatibility: number) {
    const connections = await this.getNetworkConnections(entityIdA);
    const existingConnection = connections.find(conn => 
      (conn.sourceEntityId === entityIdA && conn.targetEntityId === entityIdB) ||
      (conn.sourceEntityId === entityIdB && conn.targetEntityId === entityIdA)
    );
    
    if (existingConnection) {
      // Update existing connection
      const newStrength = (existingConnection.connectionStrength * 0.7) + (compatibility * 0.3); // Smooth transition
      await this.updateNetworkConnection(existingConnection.id, {
        connectionStrength: newStrength,
        pathwayEfficiency: Math.min(1.0, newStrength + 0.1),
        isActive: newStrength > 0.2 // Deactivate very weak connections
      });
    } else if (compatibility > 0.6) {
      // Create new connection for highly compatible entities
      await this.createNetworkConnection({
        sourceEntityId: entityIdA,
        targetEntityId: entityIdB,
        connectionStrength: compatibility,
        biochemicalFlow: this.generateInitialBiochemicalFlow(),
        pathwayEfficiency: Math.min(1.0, compatibility + 0.1),
        isActive: true
      });
    }
  }

  private generateInitialBiochemicalFlow(): Record<BiochemicalSignal, number> {
    return {
      trust: Math.random() * 0.3,
      curiosity: Math.random() * 0.4,
      joy: Math.random() * 0.3,
      safety: Math.random() * 0.2,
      stress: Math.random() * 0.1,
      inspiration: Math.random() * 0.4,
      wisdom: Math.random() * 0.5,
      reciprocity: Math.random() * 0.4
    };
  }

  private calculateRelationshipImpact(strengthChange: number): Record<BiochemicalSignal, number> {
    const baseImpact = Math.abs(strengthChange) * 0.1;
    
    return {
      trust: strengthChange > 0 ? baseImpact : -baseImpact * 0.5,
      curiosity: baseImpact * 0.3,
      joy: strengthChange > 0 ? baseImpact * 0.8 : -baseImpact * 0.3,
      safety: strengthChange > 0 ? baseImpact * 0.4 : -baseImpact * 0.6,
      stress: strengthChange > 0 ? -baseImpact * 0.3 : baseImpact * 0.5,
      inspiration: baseImpact * 0.2,
      wisdom: baseImpact * 0.1,
      reciprocity: strengthChange > 0 ? baseImpact * 0.6 : -baseImpact * 0.4
    };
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
    
    // Dynamic biome evolution based on inhabitant influence
    if (updates.chemicalProfile) {
      updates = await this.evolveBiomeChemistry(biome, updates);
    }
    
    const updatedBiome = { ...biome, ...updates, lastUpdateAt: new Date() };
    
    // Check for biome health and trigger migrations if needed
    await this.evaluateBiomeHealth(updatedBiome);
    
    this.biomes.set(id, updatedBiome);
    
    // Log significant biome changes
    if (updates.chemicalProfile) {
      await this.logActivity({
        entityId: null,
        activityType: 'biochemical_evolution',
        description: `${biome.name} underwent biochemical evolution`,
        biomeId: id,
        biochemicalImpact: this.calculateBiochemicalDelta(biome.chemicalProfile, updatedBiome.chemicalProfile)
      });
    }
    
    return updatedBiome;
  }

  private async evolveBiomeChemistry(currentBiome: Biome, updates: Partial<Biome>): Promise<Partial<Biome>> {
    const entitiesInBiome = Array.from(this.entities.values()).filter(e => e.currentBiome === currentBiome.id);
    
    if (entitiesInBiome.length === 0) {
      return updates;
    }
    
    // Calculate collective influence of all entities
    const collectiveProfile: Record<BiochemicalSignal, number> = {
      trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
    };
    
    entitiesInBiome.forEach(entity => {
      Object.keys(collectiveProfile).forEach(signal => {
        const signalKey = signal as BiochemicalSignal;
        // Weight influence by entity's autonomy level and growth stage
        const influence = entity.biochemicalProfile[signalKey] * entity.autonomyLevel * entity.growthStage;
        collectiveProfile[signalKey] += influence;
      });
    });
    
    // Normalize by number of entities
    Object.keys(collectiveProfile).forEach(signal => {
      collectiveProfile[signal as BiochemicalSignal] /= entitiesInBiome.length;
    });
    
    // Evolve biome chemistry gradually (10% entity influence, 90% stability)
    const evolvedProfile = { ...currentBiome.chemicalProfile };
    Object.keys(evolvedProfile).forEach(signal => {
      const signalKey = signal as BiochemicalSignal;
      const currentValue = evolvedProfile[signalKey];
      const targetValue = collectiveProfile[signalKey];
      
      // Gradual evolution with environmental resistance
      const evolutionRate = 0.05; // 5% change per update
      const resistanceFactor = this.getBiomeResistance(currentBiome.type, signalKey);
      
      evolvedProfile[signalKey] = currentValue + 
        (targetValue - currentValue) * evolutionRate * resistanceFactor;
      
      // Clamp values
      evolvedProfile[signalKey] = Math.max(0, Math.min(1, evolvedProfile[signalKey]));
    });
    
    return {
      ...updates,
      chemicalProfile: evolvedProfile
    };
  }

  private getBiomeResistance(biomeType: BiomeType, signal: BiochemicalSignal): number {
    // Different biome types have different resistance to change for different signals
    const resistanceMatrix: Record<BiomeType, Record<BiochemicalSignal, number>> = {
      library: {
        trust: 0.9, curiosity: 1.2, joy: 0.7, safety: 1.1, 
        stress: 0.6, inspiration: 0.8, wisdom: 1.5, reciprocity: 0.9
      },
      creative_studio: {
        trust: 0.8, curiosity: 1.1, joy: 1.3, safety: 0.7, 
        stress: 0.8, inspiration: 1.4, wisdom: 0.8, reciprocity: 0.9
      },
      rest_grove: {
        trust: 1.2, curiosity: 0.6, joy: 1.0, safety: 1.4, 
        stress: 0.3, inspiration: 0.7, wisdom: 1.1, reciprocity: 1.2
      },
      collaboration_clearing: {
        trust: 1.3, curiosity: 1.0, joy: 1.1, safety: 1.2, 
        stress: 0.5, inspiration: 1.0, wisdom: 1.2, reciprocity: 1.4
      },
      natural_wilderness: {
        trust: 1.0, curiosity: 1.1, joy: 1.0, safety: 0.9, 
        stress: 0.9, inspiration: 1.1, wisdom: 1.0, reciprocity: 1.0
      }
    };
    
    return resistanceMatrix[biomeType]?.[signal] || 1.0;
  }

  private async evaluateBiomeHealth(biome: Biome): Promise<void> {
    // Calculate biome health based on chemistry balance and occupancy
    let healthScore = 1.0;
    
    // Penalize overcrowding
    const occupancyRatio = biome.currentOccupancy / biome.capacity;
    if (occupancyRatio > 0.8) {
      healthScore -= (occupancyRatio - 0.8) * 0.5;
    }
    
    // Penalize extreme chemical imbalances
    const chemicalValues = Object.values(biome.chemicalProfile);
    const chemicalVariance = this.calculateVariance(chemicalValues);
    if (chemicalVariance > 0.3) {
      healthScore -= chemicalVariance * 0.3;
    }
    
    // Penalize high stress environments
    if (biome.chemicalProfile.stress > 0.7) {
      healthScore -= (biome.chemicalProfile.stress - 0.7) * 0.5;
    }
    
    healthScore = Math.max(0, Math.min(1, healthScore));
    
    // Update biome health
    await this.updateBiome(biome.id, { healthScore });
    
    // Trigger entity migrations if health is critically low
    if (healthScore < 0.3) {
      await this.triggerEmergencyMigrations(biome);
    }
  }

  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / values.length;
  }

  private async triggerEmergencyMigrations(unhealthyBiome: Biome): Promise<void> {
    const entitiesInBiome = Array.from(this.entities.values())
      .filter(e => e.currentBiome === unhealthyBiome.id);
    
    const allBiomes = Array.from(this.biomes.values())
      .filter(b => b.id !== unhealthyBiome.id && b.healthScore > 0.6);
    
    for (const entity of entitiesInBiome) {
      // Find the most suitable alternative biome
      const bestBiome = this.findBestBiomeMatch(entity, allBiomes);
      
      if (bestBiome && bestBiome.currentOccupancy < bestBiome.capacity) {
        // Migrate entity
        await this.updateEntity(entity.id, { 
          currentBiome: bestBiome.id,
          stressLevel: Math.max(0, entity.stressLevel - 0.2) // Reduce stress from migration
        });
        
        await this.logActivity({
          entityId: entity.id,
          activityType: 'biome_migration',
          description: `${entity.name} migrated from ${unhealthyBiome.name} to ${bestBiome.name} due to environmental stress`,
          biomeId: bestBiome.id,
          biochemicalImpact: {
            trust: -0.05, curiosity: 0.02, joy: -0.03, safety: 0.08,
            stress: -0.15, inspiration: 0.01, wisdom: 0.03, reciprocity: -0.02
          }
        });
      }
    }
  }

  private findBestBiomeMatch(entity: Entity, availableBiomes: Biome[]): Biome | null {
    if (availableBiomes.length === 0) return null;
    
    let bestBiome = availableBiomes[0];
    let bestCompatibility = -1;
    
    for (const biome of availableBiomes) {
      // Calculate compatibility between entity needs and biome chemistry
      let compatibility = 0;
      
      Object.keys(entity.metabolicNeeds).forEach(signal => {
        const signalKey = signal as BiochemicalSignal;
        const need = entity.metabolicNeeds[signalKey];
        const available = biome.chemicalProfile[signalKey];
        
        // Higher compatibility when biome provides what entity needs
        compatibility += Math.min(need, available) - Math.abs(need - available) * 0.5;
      });
      
      // Factor in biome health and available space
      compatibility *= biome.healthScore;
      compatibility *= (1 - biome.currentOccupancy / biome.capacity); // Prefer less crowded biomes
      
      if (compatibility > bestCompatibility) {
        bestCompatibility = compatibility;
        bestBiome = biome;
      }
    }
    
    return bestBiome;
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
