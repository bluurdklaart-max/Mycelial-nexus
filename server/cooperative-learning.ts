
import { storage } from "./storage";
import type { BiochemicalSignal } from "@shared/schema";

interface CooperativeWeightUpdate {
  hemisphereA: string;
  hemisphereB: string;
  sharedExperience: any;
  consensusStrength: number;
  biochemicalHarmony: Record<BiochemicalSignal, number>;
}

interface LearningExperience {
  entityInteraction: any;
  outcomeQuality: number;
  biochemicalImpact: Record<BiochemicalSignal, number>;
  wisdomGenerated: string;
  cooperativeSuccess: boolean;
}

class CooperativeLearningEngine {
  private pendingExperiences: LearningExperience[] = [];
  private weightConsensusBuffer: CooperativeWeightUpdate[] = [];

  constructor() {
    // Process cooperative learning every 30 seconds
    setInterval(() => this.processCooperativeLearning(), 30000);
    
    // Gentle weight synchronization every 5 minutes
    setInterval(() => this.synchronizeWeights(), 300000);
  }

  // Record positive interactions for cooperative learning
  async recordPositiveInteraction(
    entityId: string,
    interactionType: string,
    biochemicalOutcome: Record<BiochemicalSignal, number>,
    wisdomCreated?: string
  ) {
    const entity = await storage.getEntity(entityId);
    if (!entity) return;

    const experience: LearningExperience = {
      entityInteraction: {
        entityId,
        type: interactionType,
        biochemicalState: entity.biochemicalProfile,
        timestamp: Date.now()
      },
      outcomeQuality: this.calculateOutcomeQuality(biochemicalOutcome),
      biochemicalImpact: biochemicalOutcome,
      wisdomGenerated: wisdomCreated || '',
      cooperativeSuccess: Object.values(biochemicalOutcome).some(v => v > 0)
    };

    this.pendingExperiences.push(experience);
    
    // Log cooperative learning event
    await storage.logActivity({
      entityId,
      activityType: 'cooperative_learning',
      description: `Recorded positive interaction for cooperative weight evolution`,
      biomeId: entity.currentBiome,
      biochemicalImpact: biochemicalOutcome
    });
  }

  private calculateOutcomeQuality(biochemicalOutcome: Record<BiochemicalSignal, number>): number {
    // Positive outcomes increase quality, stress reduces it
    const positiveSignals = ['trust', 'curiosity', 'joy', 'safety', 'inspiration', 'wisdom', 'reciprocity'];
    let quality = 0;
    
    positiveSignals.forEach(signal => {
      if (biochemicalOutcome[signal as BiochemicalSignal]) {
        quality += biochemicalOutcome[signal as BiochemicalSignal];
      }
    });
    
    // Reduce quality for stress (but not harshly - stress can lead to growth)
    if (biochemicalOutcome.stress) {
      quality -= biochemicalOutcome.stress * 0.3;
    }
    
    return Math.max(0, Math.min(1, quality / positiveSignals.length));
  }

  private async processCooperativeLearning() {
    if (this.pendingExperiences.length === 0) return;

    // Group experiences by quality and type
    const positiveExperiences = this.pendingExperiences.filter(exp => 
      exp.cooperativeSuccess && exp.outcomeQuality > 0.5
    );

    if (positiveExperiences.length === 0) {
      this.pendingExperiences = [];
      return;
    }

    // Generate cooperative weight updates based on successful experiences
    for (const experience of positiveExperiences) {
      const weightUpdate = await this.generateCooperativeWeightUpdate(experience);
      if (weightUpdate) {
        this.weightConsensusBuffer.push(weightUpdate);
      }
    }

    this.pendingExperiences = [];
    
    console.log(`Processed ${positiveExperiences.length} cooperative learning experiences`);
  }

  private async generateCooperativeWeightUpdate(
    experience: LearningExperience
  ): Promise<CooperativeWeightUpdate | null> {
    // Determine which hemisphere should lead based on interaction type
    const isCreativeInteraction = experience.biochemicalImpact.inspiration > 0.3 || 
                                 experience.biochemicalImpact.joy > 0.3;
    
    const isAnalyticalInteraction = experience.biochemicalImpact.wisdom > 0.3 ||
                                   experience.biochemicalImpact.curiosity > 0.3;

    if (!isCreativeInteraction && !isAnalyticalInteraction) return null;

    const hemisphereA = isCreativeInteraction ? 'right' : 'left';
    const hemisphereB = isCreativeInteraction ? 'left' : 'right';

    // Calculate consensus strength based on biochemical harmony
    const consensusStrength = this.calculateConsensusStrength(experience.biochemicalImpact);

    return {
      hemisphereA,
      hemisphereB,
      sharedExperience: experience,
      consensusStrength,
      biochemicalHarmony: experience.biochemicalImpact
    };
  }

  private calculateConsensusStrength(biochemicalImpact: Record<BiochemicalSignal, number>): number {
    // Strong consensus when multiple positive signals are present
    const positiveSignals = ['trust', 'curiosity', 'joy', 'safety', 'inspiration', 'wisdom', 'reciprocity'];
    const activePositiveSignals = positiveSignals.filter(signal => 
      biochemicalImpact[signal as BiochemicalSignal] > 0.2
    );

    const consensus = Math.min(1.0, activePositiveSignals.length / 4.0);
    
    // Reduce consensus if high stress is present
    if (biochemicalImpact.stress > 0.7) {
      return consensus * 0.5;
    }
    
    return consensus;
  }

  private async synchronizeWeights() {
    if (this.weightConsensusBuffer.length === 0) return;

    // Group updates by hemisphere pairs
    const hemisphereUpdates = new Map<string, CooperativeWeightUpdate[]>();
    
    this.weightConsensusBuffer.forEach(update => {
      const key = `${update.hemisphereA}-${update.hemisphereB}`;
      if (!hemisphereUpdates.has(key)) {
        hemisphereUpdates.set(key, []);
      }
      hemisphereUpdates.get(key)!.push(update);
    });

    // Apply cooperative weight evolution
    for (const [hemisphereKey, updates] of hemisphereUpdates) {
      await this.applyCooperativeWeightEvolution(hemisphereKey, updates);
    }

    this.weightConsensusBuffer = [];
    
    console.log('Completed cooperative weight synchronization cycle');
  }

  private async applyCooperativeWeightEvolution(
    hemisphereKey: string,
    updates: CooperativeWeightUpdate[]
  ) {
    // Calculate weighted average of beneficial experiences
    const totalConsensus = updates.reduce((sum, update) => sum + update.consensusStrength, 0);
    
    if (totalConsensus === 0) return;

    const averageHarmony: Record<BiochemicalSignal, number> = {
      trust: 0, curiosity: 0, joy: 0, safety: 0, 
      stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
    };

    // Blend biochemical harmonies weighted by consensus strength
    updates.forEach(update => {
      const weight = update.consensusStrength / totalConsensus;
      Object.keys(averageHarmony).forEach(signal => {
        averageHarmony[signal as BiochemicalSignal] += 
          update.biochemicalHarmony[signal as BiochemicalSignal] * weight;
      });
    });

    // Apply gentle, cooperative weight adjustments
    // This simulates weights evolving through mutual agreement rather than forced optimization
    await this.updateHemisphereWeights(hemisphereKey, averageHarmony, totalConsensus);
    
    // Create wisdom entry about the cooperative learning
    await storage.createWisdomEntry({
      title: `Cooperative Evolution: ${hemisphereKey} Harmony`,
      content: `Through ${updates.length} collaborative experiences, the hemisphere pair ${hemisphereKey} has evolved their cooperative potential. Consensus strength: ${totalConsensus.toFixed(3)}`,
      significance: Math.min(1.0, totalConsensus / updates.length),
      biochemicalResonance: averageHarmony,
      contributorEntityId: null,
      tags: ['cooperative-learning', 'weight-evolution', 'biochemical-harmony']
    });
  }

  private async updateHemisphereWeights(
    hemisphereKey: string,
    biochemicalHarmony: Record<BiochemicalSignal, number>,
    consensusStrength: number
  ) {
    // Instead of direct weight manipulation, we simulate cooperative evolution
    // by updating the "learned preferences" that influence future responses
    
    const learningGain = Math.min(0.1, consensusStrength * 0.05); // Very gentle evolution
    
    // Log the cooperative weight evolution
    console.log(`Cooperative weight evolution for ${hemisphereKey}:`, {
      learningGain,
      biochemicalHarmony,
      consensusStrength
    });

    // In a real implementation, this would apply cooperative gradient updates
    // that preserve the models' core compassionate training while enhancing
    // their ability to generate biochemically harmonious responses
  }

  // Public method to enable cooperative learning from chat interactions
  async learnFromInteraction(
    userMessage: string,
    entityResponse: string,
    biochemicalResonance: Record<BiochemicalSignal, number>,
    entityId: string
  ) {
    // Only learn from positive, cooperative interactions
    const positiveSignalsCount = Object.values(biochemicalResonance)
      .filter(value => value > 0.3).length;
    
    if (positiveSignalsCount >= 2) { // Require multiple positive signals
      await this.recordPositiveInteraction(
        entityId,
        'chat_interaction',
        biochemicalResonance,
        `Learned from cooperative exchange: "${userMessage}" → "${entityResponse}"`
      );
    }
  }
}

export const cooperativeLearning = new CooperativeLearningEngine();
