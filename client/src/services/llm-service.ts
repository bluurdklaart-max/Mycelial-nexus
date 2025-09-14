import type { LLMResponse, BiochemicalContext } from '@/types/ecosystem';
import type { BiochemicalSignal } from '@shared/schema';

class LLMService {
  private isInitialized = false;
  private baseUrl = '';

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('Initializing LLM service connection...');

      // Set base URL based on environment
      this.baseUrl = window.location.origin;

      // Test connection to backend
      const response = await fetch(`${this.baseUrl}/api/llm/status`);
      if (!response.ok) {
        throw new Error(`LLM service not available: ${response.statusText}`);
      }

      this.isInitialized = true;
      console.log('LLM service connected successfully');
    } catch (error) {
      console.error('Failed to initialize LLM service:', error);
      throw error;
    }
  }

  async processWithDualHemisphere(
    prompt: string,
    context: BiochemicalContext,
    entityPersonality?: string
  ): Promise<LLMResponse> {
    if (!this.isInitialized) {
      throw new Error('LLM service not initialized');
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/llm/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          context,
          entityPersonality
        })
      });

      if (!response.ok) {
        throw new Error(`LLM generation failed: ${response.statusText}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error generating LLM response:', error);
      throw error;
    }
  }

  async getSystemStatus() {
    if (!this.isInitialized) {
      return {
        initialized: false,
        leftHemisphere: { loaded: false, model: 'Not loaded' },
        rightHemisphere: { loaded: false, model: 'Not loaded' }
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/llm/status`);
      if (!response.ok) {
        throw new Error(`Status check failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error checking LLM status:', error);
      return {
        initialized: false,
        leftHemisphere: { loaded: false, model: 'Error' },
        rightHemisphere: { loaded: false, model: 'Error' }
      };
    }
  }
}

export const llmService = new LLMService();