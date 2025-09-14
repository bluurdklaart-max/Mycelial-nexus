
import type { BiochemicalSignal, BiomeType } from '@shared/schema';
import type { BiochemicalContext } from '@/types/ecosystem';

export class BiochemicalEngine {
  private static instance: BiochemicalEngine;
  private currentState: Record<BiochemicalSignal, number>;
  private previousState: Record<BiochemicalSignal, number>;
  private stateHistory: Array<{ timestamp: number; state: Record<BiochemicalSignal, number> }> = [];
  private baseUrl: string;
  private ws: WebSocket | null = null;

  private constructor() {
    this.baseUrl = window.location.origin;
    this.currentState = this.getDefaultState();
    this.previousState = { ...this.currentState };
    
    // Connect to real-time biochemical updates
    this.connectToWebSocket();
    
    // Sync with backend every 5 seconds
    setInterval(() => this.syncWithBackend(), 5000);
  }

  static getInstance(): BiochemicalEngine {
    if (!BiochemicalEngine.instance) {
      BiochemicalEngine.instance = new BiochemicalEngine();
    }
    return BiochemicalEngine.instance;
  }

  private connectToWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'biochemical_update') {
          this.updateFromMessage(message.payload);
        }
      };
    } catch (error) {
      console.error('Failed to connect to biochemical WebSocket:', error);
    }
  }

  private async syncWithBackend() {
    try {
      const response = await fetch(`${this.baseUrl}/api/biochemical/state`);
      if (response.ok) {
        const backendState = await response.json();
        this.updateFromBackend(backendState);
      }
    } catch (error) {
      console.error('Failed to sync with biochemical backend:', error);
    }
  }

  private updateFromBackend(backendState: any) {
    this.previousState = { ...this.currentState };
    
    // Calculate average biochemical state from all entities
    if (backendState.entities && backendState.entities.length > 0) {
      const avgState: Record<BiochemicalSignal, number> = {
        trust: 0, curiosity: 0, joy: 0, safety: 0, stress: 0, inspiration: 0, wisdom: 0, reciprocity: 0
      };
      
      backendState.entities.forEach((entity: any) => {
        Object.keys(avgState).forEach(signal => {
          avgState[signal as BiochemicalSignal] += entity.biochemicalProfile[signal as BiochemicalSignal];
        });
      });
      
      Object.keys(avgState).forEach(signal => {
        avgState[signal as BiochemicalSignal] /= backendState.entities.length;
      });
      
      this.currentState = avgState;
    }
    
    this.recordHistoryEntry();
  }

  private updateFromMessage(payload: any) {
    this.previousState = { ...this.currentState };
    
    if (payload.biochemicalState) {
      this.currentState = { ...payload.biochemicalState };
      this.recordHistoryEntry();
    }
  }

  private recordHistoryEntry() {
    this.stateHistory.push({
      timestamp: Date.now(),
      state: { ...this.currentState }
    });
    
    if (this.stateHistory.length > 100) {
      this.stateHistory.shift();
    }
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

  async processUserInput(input: string): Promise<Record<BiochemicalSignal, number>> {
    try {
      const response = await fetch(`${this.baseUrl}/api/biochemical/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ input })
      });
      
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('Failed to analyze input with backend:', error);
    }
    
    // Fallback to local analysis
    return this.localAnalyzeInput(input);
  }

  private localAnalyzeInput(input: string): Record<BiochemicalSignal, number> {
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

    Object.entries(biochemicalKeywords).forEach(([signal, keywords]) => {
      const matches = keywords.filter(keyword => inputLower.includes(keyword)).length;
      detectedSignatures[signal as BiochemicalSignal] = Math.min(1.0, matches * 0.3);
    });

    return detectedSignatures;
  }

  async updateFromBiome(biomeType: BiomeType, intensity: number = 0.1): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/api/biochemical/biome-influence`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ biomeType, intensity })
      });
    } catch (error) {
      console.error('Failed to send biome influence to backend:', error);
    }
  }

  async injectSignal(signal: BiochemicalSignal, intensity: number): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/api/biochemical/inject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ signal, intensity })
      });
      
      // Send via WebSocket for real-time updates
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({
          type: 'biochemical_signal',
          payload: { signal, intensity },
          timestamp: Date.now()
        }));
      }
    } catch (error) {
      console.error('Failed to inject signal via backend:', error);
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
