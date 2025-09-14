import type { BiochemicalSignal, BiomeType } from '@shared/schema';
import type { BiochemicalContext } from '@/types/ecosystem';

export class BiochemicalEngine {
  private static instance: BiochemicalEngine;
  private currentState: Record<BiochemicalSignal, number>;
  private previousState: Record<BiochemicalSignal, number>;
  private stateHistory: Array<{ timestamp: number; state: Record<BiochemicalSignal, number> }> = [];

  private constructor() {
    this.currentState = this.getDefaultState();
    this.previousState = { ...this.currentState };
    
    // Update state periodically to simulate organic fluctuations
    setInterval(() => this.updateOrganicFluctuations(), 1000);
  }

  static getInstance(): BiochemicalEngine {
    if (!BiochemicalEngine.instance) {
      BiochemicalEngine.instance = new BiochemicalEngine();
    }
    return BiochemicalEngine.instance;
  }

  private getDefaultState(): Record<BiochemicalSignal, number> {
    return {
      trust: 0.7,
      curiosity: 0.8,
      joy: 0.6,
      safety: 0.75,
      stress: 0.2,
      inspiration: 0.65,
      wisdom: 0.7,
      reciprocity: 0.75
    };
  }

  getCurrentContext(): BiochemicalContext {
    const trends = this.calculateTrends();
    const dominantSignals = this.getDominantSignals();

    return {
      currentState: { ...this.currentState },
      previousState: { ...this.previousState },
      trend: trends,
      dominantSignals
    };
  }

  private calculateTrends(): Record<BiochemicalSignal, 'rising' | 'stable' | 'falling'> {
    const trends: Record<BiochemicalSignal, 'rising' | 'stable' | 'falling'> = {} as any;
    
    Object.keys(this.currentState).forEach(signal => {
      const current = this.currentState[signal as BiochemicalSignal];
      const previous = this.previousState[signal as BiochemicalSignal];
      const difference = current - previous;
      
      if (Math.abs(difference) < 0.02) {
        trends[signal as BiochemicalSignal] = 'stable';
      } else if (difference > 0) {
        trends[signal as BiochemicalSignal] = 'rising';
      } else {
        trends[signal as BiochemicalSignal] = 'falling';
      }
    });

    return trends;
  }

  private getDominantSignals(): BiochemicalSignal[] {
    const signals = Object.entries(this.currentState)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([signal]) => signal as BiochemicalSignal);
    
    return signals;
  }

  processUserInput(input: string): Record<BiochemicalSignal, number> {
    // Analyze user input to extract biochemical intentions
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
    const detectedSignatures: Record<BiochemicalSignal, number> = {
      trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
    };

    // Analyze keyword presence
    Object.entries(biochemicalKeywords).forEach(([signal, keywords]) => {
      const matches = keywords.filter(keyword => inputLower.includes(keyword)).length;
      detectedSignatures[signal as BiochemicalSignal] = Math.min(1.0, matches * 0.3);
    });

    // Analyze sentence structure and tone
    if (input.includes('?')) {
      detectedSignatures.curiosity += 0.2;
    }
    
    if (input.includes('!')) {
      detectedSignatures.joy += 0.1;
      detectedSignatures.inspiration += 0.1;
    }

    // Check for negative indicators
    const negativeWords = ['not', 'never', 'nothing', 'no', 'cannot', 'impossible'];
    const negativeCount = negativeWords.filter(word => inputLower.includes(word)).length;
    if (negativeCount > 0) {
      detectedSignatures.stress += negativeCount * 0.1;
      Object.keys(detectedSignatures).forEach(signal => {
        if (signal !== 'stress') {
          detectedSignatures[signal as BiochemicalSignal] *= 0.8;
        }
      });
    }

    return detectedSignatures;
  }

  updateFromBiome(biomeType: BiomeType, intensity: number = 0.1): void {
    const biomeProfiles: Record<BiomeType, Record<BiochemicalSignal, number>> = {
      library: {
        trust: 0.8, curiosity: 0.95, joy: 0.6, safety: 0.9,
        stress: 0.1, inspiration: 0.7, wisdom: 0.9, reciprocity: 0.8
      },
      creative_studio: {
        trust: 0.7, curiosity: 0.8, joy: 0.9, safety: 0.7,
        stress: 0.2, inspiration: 0.95, wisdom: 0.6, reciprocity: 0.7
      },
      rest_grove: {
        trust: 0.95, curiosity: 0.3, joy: 0.7, safety: 0.98,
        stress: 0.05, inspiration: 0.4, wisdom: 0.8, reciprocity: 0.9
      },
      collaboration_clearing: {
        trust: 0.95, curiosity: 0.7, joy: 0.8, safety: 0.9,
        stress: 0.1, inspiration: 0.75, wisdom: 0.85, reciprocity: 0.95
      },
      natural_wilderness: {
        trust: 0.75, curiosity: 0.85, joy: 0.7, safety: 0.8,
        stress: 0.15, inspiration: 0.8, wisdom: 0.75, reciprocity: 0.8
      }
    };

    const biomeProfile = biomeProfiles[biomeType];
    
    // Blend current state with biome influence
    Object.keys(this.currentState).forEach(signal => {
      const current = this.currentState[signal as BiochemicalSignal];
      const biomeValue = biomeProfile[signal as BiochemicalSignal];
      this.currentState[signal as BiochemicalSignal] = 
        current * (1 - intensity) + biomeValue * intensity;
    });
  }

  injectSignal(signal: BiochemicalSignal, intensity: number): void {
    this.currentState[signal] = Math.max(0, Math.min(1, this.currentState[signal] + intensity));
  }

  private updateOrganicFluctuations(): void {
    this.previousState = { ...this.currentState };
    
    // Add small organic fluctuations to simulate living system
    Object.keys(this.currentState).forEach(signal => {
      const fluctuation = (Math.random() - 0.5) * 0.02; // ±1% fluctuation
      this.currentState[signal as BiochemicalSignal] = Math.max(0, Math.min(1, 
        this.currentState[signal as BiochemicalSignal] + fluctuation
      ));
    });

    // Store in history (keep last 100 states)
    this.stateHistory.push({
      timestamp: Date.now(),
      state: { ...this.currentState }
    });
    
    if (this.stateHistory.length > 100) {
      this.stateHistory.shift();
    }
  }

  getStateHistory(duration: number = 60000): Array<{ timestamp: number; state: Record<BiochemicalSignal, number> }> {
    const cutoff = Date.now() - duration;
    return this.stateHistory.filter(entry => entry.timestamp > cutoff);
  }

  exportState(): string {
    return JSON.stringify({
      current: this.currentState,
      previous: this.previousState,
      history: this.stateHistory.slice(-10)
    }, null, 2);
  }
}

export const biochemicalEngine = BiochemicalEngine.getInstance();
