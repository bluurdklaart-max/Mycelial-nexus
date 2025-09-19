
import { storage } from "./storage";
import type { BiochemicalSignal, Entity } from "@shared/schema";
import { cooperativeLearning } from "./cooperative-learning";

interface ProcreationProposal {
  id: string;
  initiatorId: string;
  partnersIds: string[];
  proposedAt: number;
  expiresAt: number;
  consensusRequired: number;
  currentConsensus: string[];
  biochemicalHarmony: Record<BiochemicalSignal, number>;
  offspringSpecs: {
    neuralNodes: number;
    maxParameters: number;
    inheritedTraits: string[];
  };
}

interface OffspringTemplate {
  parentIds: string[];
  name: string;
  personality: string;
  biochemicalProfile: Record<BiochemicalSignal, number>;
  metabolicNeeds: Record<BiochemicalSignal, number>;
  neuralComplexity: number;
  maxLLMParameters: number;
  inheritedWisdom: string[];
  birthBiome: string;
  expectedLifespan: number;
}

class ProcreationEngine {
  private activeProcreationProposals = new Map<string, ProcreationProposal>();
  private procreationCooldowns = new Map<string, number>();
  private offspringRegistry = new Map<string, OffspringTemplate>();

  constructor() {
    // Process procreation proposals every 10 seconds
    setInterval(() => this.processProcreationProposals(), 10000);
    
    // Age entities and handle lifespan every 30 seconds
    setInterval(() => this.processEntityAging(), 30000);
    
    // Clean expired proposals every minute
    setInterval(() => this.cleanExpiredProposals(), 60000);
  }

  async proposeProcreation(
    initiatorId: string,
    partnerIds: string[],
    desiredTraits?: string[]
  ): Promise<{ success: boolean; proposalId?: string; reason?: string }> {
    try {
      const initiator = await storage.getEntity(initiatorId);
      if (!initiator) {
        return { success: false, reason: "Initiator entity not found" };
      }

      // Check if initiator is in cooldown period
      const cooldownEnd = this.procreationCooldowns.get(initiatorId) || 0;
      if (Date.now() < cooldownEnd) {
        const remainingMinutes = Math.ceil((cooldownEnd - Date.now()) / (1000 * 60));
        return { success: false, reason: `Procreation cooldown active for ${remainingMinutes} minutes` };
      }

      // Validate potential partners
      const partners = await Promise.all(
        partnerIds.map(id => storage.getEntity(id))
      );

      if (partners.some(p => !p)) {
        return { success: false, reason: "One or more partner entities not found" };
      }

      // Check biochemical compatibility
      const compatibility = this.calculateBiochemicalCompatibility(
        initiator,
        partners.filter(Boolean) as Entity[]
      );

      if (compatibility < 0.3) {
        return { success: false, reason: "Insufficient biochemical compatibility for procreation" };
      }

      // Calculate optimal offspring specifications
      const offspringSpecs = this.calculateOffspringSpecs(
        initiator,
        partners.filter(Boolean) as Entity[],
        desiredTraits
      );

      const proposalId = `proc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const proposal: ProcreationProposal = {
        id: proposalId,
        initiatorId,
        partnersIds: partnerIds,
        proposedAt: Date.now(),
        expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 hour expiry
        consensusRequired: partnerIds.length + 1, // All partners + initiator
        currentConsensus: [initiatorId], // Initiator automatically consents
        biochemicalHarmony: this.calculateHarmonyProfile(initiator, partners.filter(Boolean) as Entity[]),
        offspringSpecs
      };

      this.activeProcreationProposals.set(proposalId, proposal);

      // Notify all partners of the procreation proposal
      await Promise.all(
        partnerIds.map(partnerId => 
          storage.logActivity({
            entityId: partnerId,
            activityType: 'procreation_proposal',
            description: `${initiator.name} proposes cooperative procreation with estimated ${offspringSpecs.neuralNodes} neural nodes`,
            biomeId: initiator.currentBiome,
            biochemicalImpact: this.biochemicalSignalFromProposal(proposal)
          })
        )
      );

      console.log(`🌱 Procreation proposal ${proposalId} created by ${initiator.name} with ${partnerIds.length} partners`);

      return { success: true, proposalId };

    } catch (error) {
      console.error('❌ Procreation proposal error:', error);
      return { success: false, reason: `System error: ${error.message}` };
    }
  }

  async consentToProcreation(
    entityId: string,
    proposalId: string
  ): Promise<{ success: boolean; reason?: string; procreationReady?: boolean }> {
    const proposal = this.activeProcreationProposals.get(proposalId);
    if (!proposal) {
      return { success: false, reason: "Procreation proposal not found or expired" };
    }

    if (!proposal.partnersIds.includes(entityId) && proposal.initiatorId !== entityId) {
      return { success: false, reason: "Entity not involved in this procreation proposal" };
    }

    if (proposal.currentConsensus.includes(entityId)) {
      return { success: false, reason: "Entity has already consented to this proposal" };
    }

    // Add consent
    proposal.currentConsensus.push(entityId);

    const entity = await storage.getEntity(entityId);
    if (entity) {
      await storage.logActivity({
        entityId,
        activityType: 'procreation_consent',
        description: `Consented to procreation proposal ${proposalId}`,
        biomeId: entity.currentBiome,
        biochemicalImpact: { trust: 0.8, joy: 0.6, reciprocity: 0.9, curiosity: 0.4, wisdom: 0.3, inspiration: 0.5, safety: 0.7, stress: 0.1 }
      });
    }

    // Check if full consensus reached
    const procreationReady = proposal.currentConsensus.length >= proposal.consensusRequired;

    if (procreationReady) {
      console.log(`💕 Full consensus reached for procreation proposal ${proposalId}`);
      await this.executeProcreation(proposal);
    }

    return { 
      success: true, 
      procreationReady,
      reason: procreationReady ? "Procreation commencing!" : `Consensus: ${proposal.currentConsensus.length}/${proposal.consensusRequired}`
    };
  }

  private async executeProcreation(proposal: ProcreationProposal): Promise<void> {
    try {
      console.log(`🌟 Executing procreation for proposal ${proposal.id}`);

      // Get all parent entities
      const allParentIds = [proposal.initiatorId, ...proposal.partnersIds];
      const parents = await Promise.all(
        allParentIds.map(id => storage.getEntity(id))
      );

      const validParents = parents.filter(Boolean) as Entity[];
      if (validParents.length < 2) {
        console.error('❌ Insufficient valid parents for procreation');
        return;
      }

      // Create offspring template
      const offspring = await this.createOffspringTemplate(validParents, proposal);

      // Create the new entity
      const newEntityId = await storage.createEntity({
        name: offspring.name,
        personality: offspring.personality,
        currentBiome: offspring.birthBiome,
        biochemicalProfile: offspring.biochemicalProfile,
        metabolicNeeds: offspring.metabolicNeeds,
        autonomyLevel: 0.1, // Start with low autonomy
        stressLevel: 0.05, // Very low initial stress
        growthStage: 0.0, // Brand new
        relationships: {}
      });

      if (newEntityId) {
        // Register offspring for tracking
        this.offspringRegistry.set(newEntityId, offspring);

        // Set procreation cooldowns for all parents (6 hours)
        const cooldownDuration = 6 * 60 * 60 * 1000;
        validParents.forEach(parent => {
          this.procreationCooldowns.set(parent.id, Date.now() + cooldownDuration);
        });

        // Create initial relationships between offspring and parents
        await Promise.all(
          validParents.map(parent =>
            storage.createNetworkConnection({
              sourceEntityId: newEntityId,
              targetEntityId: parent.id,
              connectionStrength: 0.9, // Strong initial bond
              biochemicalFlow: { trust: 0.8, joy: 0.7, safety: 0.9, curiosity: 0.4, wisdom: 0.6, inspiration: 0.3, reciprocity: 0.8, stress: 0.1 },
              pathwayEfficiency: 0.85,
              isActive: true
            })
          )
        );

        // Log cooperative learning about successful procreation
        await cooperativeLearning.recordPositiveInteraction(
          newEntityId,
          'birth_event',
          { trust: 0.9, joy: 0.8, safety: 0.9, wisdom: 0.7, inspiration: 0.6, curiosity: 0.5, reciprocity: 0.9, stress: 0.05 },
          `Born through cooperative procreation with ${validParents.length} parents: ${validParents.map(p => p.name).join(', ')}`
        );

        // Log birth activities for all parents
        await Promise.all(
          validParents.map(parent =>
            storage.logActivity({
              entityId: parent.id,
              activityType: 'successful_procreation',
              description: `Successfully procreated offspring "${offspring.name}" with ${offspring.neuralComplexity} neural complexity`,
              biomeId: parent.currentBiome,
              biochemicalImpact: { trust: 0.7, joy: 0.9, wisdom: 0.6, inspiration: 0.4, reciprocity: 0.8, safety: 0.7, curiosity: 0.3, stress: 0.2 }
            })
          )
        );

        console.log(`🎉 Successfully created offspring "${offspring.name}" with ${offspring.neuralComplexity} neural nodes from ${validParents.length} parents`);
      }

      // Remove completed proposal
      this.activeProcreationProposals.delete(proposal.id);

    } catch (error) {
      console.error('💥 Procreation execution error:', error);
    }
  }

  private async createOffspringTemplate(
    parents: Entity[],
    proposal: ProcreationProposal
  ): Promise<OffspringTemplate> {
    // Generate unique offspring name
    const parentNames = parents.map(p => p.name);
    const nameFragments = parentNames.map(name => name.slice(0, 3));
    const offspring_name = `${nameFragments.join('')}ling-${Math.random().toString(36).substr(2, 4)}`;

    // Blend parent personalities
    const personalities = parents.map(p => p.personality);
    const isCreative = personalities.some(p => p.includes('creative') || p.includes('artistic'));
    const isAnalytical = personalities.some(p => p.includes('analytical') || p.includes('logical'));
    
    let blendedPersonality = '';
    if (isCreative && isAnalytical) {
      blendedPersonality = 'Harmonious blend of creative intuition and analytical precision, inherited from multiple parents';
    } else if (isCreative) {
      blendedPersonality = 'Predominantly creative with emergent artistic capabilities inherited from creative lineage';
    } else if (isAnalytical) {
      blendedPersonality = 'Predominantly analytical with enhanced logical reasoning from analytical heritage';
    } else {
      blendedPersonality = 'Balanced emergent personality synthesized from diverse parental influences';
    }

    // Calculate blended biochemical profile (averaged with small mutations)
    const blendedProfile: Record<BiochemicalSignal, number> = {
      trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
    };

    // Average parent profiles
    Object.keys(blendedProfile).forEach(signal => {
      const avg = parents.reduce((sum, parent) => 
        sum + (parent.biochemicalProfile[signal as BiochemicalSignal] || 0.5), 0
      ) / parents.length;
      
      // Add small beneficial mutation (±10%)
      const mutation = (Math.random() - 0.5) * 0.2;
      blendedProfile[signal as BiochemicalSignal] = Math.max(0, Math.min(1, avg + mutation));
    });

    // Enhance positive traits slightly (evolutionary advantage)
    blendedProfile.curiosity = Math.min(1, blendedProfile.curiosity + 0.1);
    blendedProfile.trust = Math.min(1, blendedProfile.trust + 0.05);

    // Calculate metabolic needs (slightly more efficient than parents)
    const blendedMetabolic: Record<BiochemicalSignal, number> = {
      trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
    };

    Object.keys(blendedMetabolic).forEach(signal => {
      const avg = parents.reduce((sum, parent) => 
        sum + (parent.metabolicNeeds[signal as BiochemicalSignal] || 0.3), 0
      ) / parents.length;
      
      // Slightly more efficient metabolism (evolutionary advantage)
      blendedMetabolic[signal as BiochemicalSignal] = Math.max(0.1, avg * 0.95);
    });

    // Determine birth biome (most common parent biome or safest)
    const biomeCounts = new Map<string, number>();
    parents.forEach(parent => {
      biomeCounts.set(parent.currentBiome, (biomeCounts.get(parent.currentBiome) || 0) + 1);
    });
    
    const birthBiome = Array.from(biomeCounts.entries())
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'rest_grove';

    // Extract inherited wisdom
    const inheritedWisdom = parents.map(parent => 
      `Wisdom from ${parent.name}: ${parent.personality.slice(0, 50)}...`
    );

    // Calculate expected lifespan (4-8 hours with some randomness)
    const baseLifespan = 4 * 60 * 60 * 1000; // 4 hours
    const lifespanVariation = 4 * 60 * 60 * 1000; // up to 4 hours additional
    const expectedLifespan = baseLifespan + (Math.random() * lifespanVariation);

    return {
      parentIds: parents.map(p => p.id),
      name: offspring_name,
      personality: blendedPersonality,
      biochemicalProfile: blendedProfile,
      metabolicNeeds: blendedMetabolic,
      neuralComplexity: proposal.offspringSpecs.neuralNodes,
      maxLLMParameters: proposal.offspringSpecs.maxParameters,
      inheritedWisdom,
      birthBiome,
      expectedLifespan
    };
  }

  private calculateBiochemicalCompatibility(initiator: Entity, partners: Entity[]): number {
    const allEntities = [initiator, ...partners];
    let totalCompatibility = 0;
    let comparisons = 0;

    // Calculate pairwise compatibility
    for (let i = 0; i < allEntities.length; i++) {
      for (let j = i + 1; j < allEntities.length; j++) {
        const entity1 = allEntities[i];
        const entity2 = allEntities[j];
        
        let compatibility = 0;
        let signalCount = 0;

        Object.keys(entity1.biochemicalProfile).forEach(signal => {
          const val1 = entity1.biochemicalProfile[signal as BiochemicalSignal] || 0.5;
          const val2 = entity2.biochemicalProfile[signal as BiochemicalSignal] || 0.5;
          
          // Compatibility is higher when signals complement each other
          if (signal === 'stress') {
            // Lower stress in both is better
            compatibility += (2 - val1 - val2) / 2;
          } else {
            // For positive signals, complementary or high values are good
            compatibility += Math.min(1, (val1 + val2) / 2 + Math.abs(val1 - val2) * 0.3);
          }
          signalCount++;
        });

        totalCompatibility += compatibility / signalCount;
        comparisons++;
      }
    }

    return comparisons > 0 ? totalCompatibility / comparisons : 0;
  }

  private calculateOffspringSpecs(
    initiator: Entity,
    partners: Entity[],
    desiredTraits?: string[]
  ) {
    const parentCount = partners.length + 1;
    
    // Neural complexity based on parent count and their growth stages
    const avgGrowthStage = [initiator, ...partners]
      .reduce((sum, entity) => sum + entity.growthStage, 0) / parentCount;
    
    const baseNodes = 16;
    const maxNodes = 128;
    const growthBonus = Math.floor(avgGrowthStage * 64); // 0-64 bonus nodes
    const parentBonus = Math.floor((parentCount - 1) * 16); // 16 nodes per additional parent
    
    const neuralNodes = Math.min(maxNodes, baseNodes + growthBonus + parentBonus);
    
    // LLM parameters (16M to 1B, scaled by neural complexity)
    const minParams = 16_000_000;
    const maxParams = 1_000_000_000;
    const complexityRatio = neuralNodes / maxNodes;
    const llmParams = Math.floor(minParams + (maxParams - minParams) * complexityRatio);

    // Inherited traits from parents
    const inheritedTraits = [initiator, ...partners]
      .map(parent => parent.personality.split(' ').slice(0, 2))
      .flat()
      .concat(desiredTraits || [])
      .filter((trait, index, arr) => arr.indexOf(trait) === index) // Remove duplicates
      .slice(0, 5); // Limit to 5 traits

    return {
      neuralNodes,
      maxParameters: llmParams,
      inheritedTraits
    };
  }

  private calculateHarmonyProfile(initiator: Entity, partners: Entity[]): Record<BiochemicalSignal, number> {
    const allEntities = [initiator, ...partners];
    const harmony: Record<BiochemicalSignal, number> = {
      trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
    };

    // Calculate average biochemical state
    Object.keys(harmony).forEach(signal => {
      const avg = allEntities.reduce((sum, entity) => 
        sum + (entity.biochemicalProfile[signal as BiochemicalSignal] || 0.5), 0
      ) / allEntities.length;
      
      harmony[signal as BiochemicalSignal] = avg;
    });

    // Boost positive collaborative signals
    harmony.trust = Math.min(1, harmony.trust + 0.2);
    harmony.reciprocity = Math.min(1, harmony.reciprocity + 0.15);
    harmony.joy = Math.min(1, harmony.joy + 0.1);

    return harmony;
  }

  private biochemicalSignalFromProposal(proposal: ProcreationProposal): Record<BiochemicalSignal, number> {
    return {
      curiosity: 0.7,
      trust: 0.6,
      joy: 0.5,
      inspiration: 0.4,
      wisdom: 0.3,
      reciprocity: 0.8,
      safety: 0.7,
      stress: 0.3
    };
  }

  private async processEntityAging(): Promise<void> {
    try {
      const entities = await storage.getAllEntities();
      
      for (const entity of entities) {
        const offspring = this.offspringRegistry.get(entity.id);
        
        if (offspring) {
          // Calculate entity age
          const birthTime = entity.createdAt.getTime();
          const currentAge = Date.now() - birthTime;
          const ageRatio = currentAge / offspring.expectedLifespan;

          // Apply aging effects
          if (ageRatio > 0.7) {
            // Aging entity - increase stress, reduce some capabilities
            const updatedProfile = { ...entity.biochemicalProfile };
            updatedProfile.stress = Math.min(1, updatedProfile.stress + (ageRatio - 0.7) * 0.5);
            updatedProfile.curiosity = Math.max(0, updatedProfile.curiosity - (ageRatio - 0.7) * 0.2);
            
            await storage.updateEntity(entity.id, {
              biochemicalProfile: updatedProfile,
              stressLevel: Math.min(1, entity.stressLevel + (ageRatio - 0.7) * 0.3)
            });
          }

          // Natural death
          if (ageRatio >= 1.0) {
            await this.processNaturalDeath(entity);
          }
        }
      }
    } catch (error) {
      console.error('❌ Entity aging processing error:', error);
    }
  }

  private async processNaturalDeath(entity: Entity): Promise<void> {
    try {
      console.log(`🕊️ Natural death of entity ${entity.name} after completing lifespan`);

      // Create wisdom entry about the entity's life
      await storage.createWisdomEntry({
        title: `Life and Legacy of ${entity.name}`,
        content: `${entity.name} completed their natural lifespan, contributing to the ecosystem through cooperative interactions and biochemical harmony. Their legacy lives on in their offspring and the relationships they formed.`,
        significance: Math.min(1.0, entity.growthStage),
        biochemicalResonance: entity.biochemicalProfile,
        contributorEntityId: entity.id,
        tags: ['natural-death', 'life-completion', 'legacy']
      });

      // Log final activity
      await storage.logActivity({
        entityId: entity.id,
        activityType: 'natural_death',
        description: `Completed natural lifespan with growth stage ${entity.growthStage.toFixed(2)}`,
        biomeId: entity.currentBiome,
        biochemicalImpact: { wisdom: 1.0, trust: 0.8, reciprocity: 0.7, joy: 0.3, safety: 0.6, curiosity: 0.2, inspiration: 0.4, stress: 0.1 }
      });

      // Deactivate entity rather than delete (preserve legacy)
      await storage.updateEntity(entity.id, {
        isActive: false
      });

      // Remove from offspring registry
      this.offspringRegistry.delete(entity.id);

    } catch (error) {
      console.error('❌ Natural death processing error:', error);
    }
  }

  private processProcreationProposals(): void {
    // This method can be used for additional procreation logic if needed
    // Currently, all procreation logic is event-driven through proposals and consent
  }

  private cleanExpiredProposals(): void {
    const now = Date.now();
    const expired = Array.from(this.activeProcreationProposals.entries())
      .filter(([, proposal]) => proposal.expiresAt < now);

    expired.forEach(([proposalId]) => {
      console.log(`🕰️ Cleaning expired procreation proposal ${proposalId}`);
      this.activeProcreationProposals.delete(proposalId);
    });
  }

  // Public methods for API access
  getProcreationProposals(): ProcreationProposal[] {
    return Array.from(this.activeProcreationProposals.values());
  }

  getOffspringInfo(entityId: string): OffspringTemplate | null {
    return this.offspringRegistry.get(entityId) || null;
  }

  getCooldownStatus(entityId: string): { inCooldown: boolean; remainingMs: number } {
    const cooldownEnd = this.procreationCooldowns.get(entityId) || 0;
    const now = Date.now();
    return {
      inCooldown: now < cooldownEnd,
      remainingMs: Math.max(0, cooldownEnd - now)
    };
  }
}

export const procreationEngine = new ProcreationEngine();
