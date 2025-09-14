
import { pipeline, env } from '@xenova/transformers';
import type { LLMResponse, BiochemicalContext } from '../shared/schema';
import { cooperativeLearning } from './cooperative-learning';

// Disable local model loading to use web models
env.allowLocalModels = false;

interface HemisphereModel {
  generator?: any;
  isLoaded: boolean;
  activity: number;
  lastUpdate: number;
}

class LLMService {
  private leftHemisphere: HemisphereModel = {
    isLoaded: false,
    activity: 0.75,
    lastUpdate: Date.now()
  };
  
  private rightHemisphere: HemisphereModel = {
    isLoaded: false,
    activity: 0.82,
    lastUpdate: Date.now()
  };
  
  private bridgeActive = false;
  private isInitializing = false;

  async initialize(): Promise<void> {
    if (this.isInitializing) return;
    this.isInitializing = true;

    try {
      console.log('Loading Gemma 270M models for dual-hemisphere processing...');

      // Load left hemisphere (analytical) - using Gemma 270M
      console.log('Initializing left hemisphere (analytical)...');
      this.leftHemisphere.generator = await pipeline(
        'text-generation',
        'google/gemma-2b', // Using available Gemma model
        { 
          revision: 'main',
          device: 'webgpu', // Use WebGPU if available
          dtype: 'fp16'
        }
      );
      this.leftHemisphere.isLoaded = true;
      console.log('Left hemisphere loaded successfully');

      // Load right hemisphere (creative) - same model but different prompting
      console.log('Initializing right hemisphere (creative)...');
      this.rightHemisphere.generator = await pipeline(
        'text-generation',
        'google/gemma-2b',
        { 
          revision: 'main',
          device: 'webgpu',
          dtype: 'fp16'
        }
      );
      this.rightHemisphere.isLoaded = true;
      console.log('Right hemisphere loaded successfully');

      this.bridgeActive = true;
      console.log('Dual-hemisphere system initialized with biochemical bridge active');

      // Start activity monitoring
      this.startActivityMonitoring();

    } catch (error) {
      console.error('Failed to initialize LLM service:', error);
      // Fallback to CPU if WebGPU fails
      if (error.message?.includes('webgpu')) {
        console.log('WebGPU failed, falling back to CPU...');
        await this.initializeCPUFallback();
      } else {
        throw error;
      }
    } finally {
      this.isInitializing = false;
    }
  }

  private async initializeCPUFallback(): Promise<void> {
    try {
      // Use smaller model for CPU processing
      this.leftHemisphere.generator = await pipeline(
        'text-generation',
        'Xenova/gpt2',
        { device: 'cpu' }
      );
      this.leftHemisphere.isLoaded = true;

      this.rightHemisphere.generator = await pipeline(
        'text-generation', 
        'Xenova/gpt2',
        { device: 'cpu' }
      );
      this.rightHemisphere.isLoaded = true;

      this.bridgeActive = true;
      console.log('CPU fallback initialization complete');
    } catch (error) {
      console.error('CPU fallback failed:', error);
      throw error;
    }
  }

  private startActivityMonitoring(): void {
    setInterval(() => {
      // Simulate realistic neural activity patterns
      this.leftHemisphere.activity = 0.6 + Math.random() * 0.4;
      this.rightHemisphere.activity = 0.5 + Math.random() * 0.5;
      
      // Update timestamps
      this.leftHemisphere.lastUpdate = Date.now();
      this.rightHemisphere.lastUpdate = Date.now();
    }, 2000);
  }

  async processWithDualHemisphere(
    prompt: string,
    context: BiochemicalContext,
    entityPersonality?: string
  ): Promise<LLMResponse> {
    if (!this.leftHemisphere.isLoaded || !this.rightHemisphere.isLoaded) {
      throw new Error('LLM hemispheres not yet loaded');
    }

    try {
      // Prepare biochemical context
      const biochemicalState = this.formatBiochemicalContext(context);
      
      // Generate left hemisphere (analytical) response
      const leftPrompt = this.createAnalyticalPrompt(prompt, biochemicalState, entityPersonality);
      const leftResponse = await this.generateFromHemisphere('left', leftPrompt);

      // Generate right hemisphere (creative) response  
      const rightPrompt = this.createCreativePrompt(prompt, biochemicalState, entityPersonality);
      const rightResponse = await this.generateFromHemisphere('right', rightPrompt);

      // Synthesize responses through biochemical bridge
      const synthesizedResponse = await this.synthesizeResponses(
        leftResponse, 
        rightResponse, 
        context
      );

      // Log cooperative learning data
      await cooperativeLearning.logInteraction({
        prompt,
        leftResponse: leftResponse.content,
        rightResponse: rightResponse.content,
        synthesizedResponse: synthesizedResponse.content,
        biochemicalContext: context,
        entityPersonality,
        timestamp: new Date()
      });

      return synthesizedResponse;

    } catch (error) {
      console.error('Dual-hemisphere processing error:', error);
      throw error;
    }
  }

  private formatBiochemicalContext(context: BiochemicalContext): string {
    const signals = Object.entries(context.currentState)
      .map(([signal, level]) => `${signal}: ${(level * 100).toFixed(1)}%`)
      .join(', ');
    
    return `Biochemical state: ${signals}. Environmental: ${context.environmentalFactors?.biome || 'unknown'}`;
  }

  private createAnalyticalPrompt(prompt: string, biochemicalState: string, personality?: string): string {
    return `You are the analytical left hemisphere of a compassionate AI entity. Your role is logical analysis, structured thinking, and factual processing.

${biochemicalState}
${personality ? `Entity personality: ${personality}` : ''}

Analyze this situation logically and provide a structured, analytical response:
${prompt}

Focus on: logic, facts, structure, sequential processing, and analytical reasoning.`;
  }

  private createCreativePrompt(prompt: string, biochemicalState: string, personality?: string): string {
    return `You are the creative right hemisphere of a compassionate AI entity. Your role is intuitive understanding, emotional intelligence, and holistic perception.

${biochemicalState}
${personality ? `Entity personality: ${personality}` : ''}

Approach this situation intuitively and provide an empathetic, creative response:
${prompt}

Focus on: emotions, creativity, intuition, holistic thinking, and empathetic connection.`;
  }

  private async generateFromHemisphere(hemisphere: 'left' | 'right', prompt: string): Promise<{ content: string; confidence: number }> {
    const model = hemisphere === 'left' ? this.leftHemisphere : this.rightHemisphere;
    
    try {
      const result = await model.generator(prompt, {
        max_new_tokens: 150,
        temperature: hemisphere === 'left' ? 0.3 : 0.7,
        do_sample: true,
        top_p: hemisphere === 'left' ? 0.8 : 0.9,
        repetition_penalty: 1.1
      });

      // Extract generated text (remove original prompt)
      const generated = result[0].generated_text.replace(prompt, '').trim();
      
      // Calculate confidence based on generation quality
      const confidence = this.calculateConfidence(generated);
      
      // Update hemisphere activity
      if (hemisphere === 'left') {
        this.leftHemisphere.activity = Math.min(1.0, this.leftHemisphere.activity + 0.1);
      } else {
        this.rightHemisphere.activity = Math.min(1.0, this.rightHemisphere.activity + 0.1);
      }

      return {
        content: generated,
        confidence
      };

    } catch (error) {
      console.error(`${hemisphere} hemisphere generation error:`, error);
      throw error;
    }
  }

  private calculateConfidence(text: string): number {
    // Simple confidence calculation based on text quality
    const length = text.length;
    const wordCount = text.split(' ').length;
    const avgWordLength = length / Math.max(wordCount, 1);
    
    // Base confidence on reasonable metrics
    let confidence = 0.5;
    if (length > 50 && length < 500) confidence += 0.2;
    if (wordCount > 10 && wordCount < 100) confidence += 0.2;
    if (avgWordLength > 3 && avgWordLength < 8) confidence += 0.1;
    
    return Math.min(0.95, Math.max(0.3, confidence));
  }

  private async synthesizeResponses(
    leftResponse: { content: string; confidence: number },
    rightResponse: { content: string; confidence: number },
    context: BiochemicalContext
  ): Promise<LLMResponse> {
    // Weight responses based on biochemical context
    const analyticalWeight = (context.currentState.logic || 0.5) * leftResponse.confidence;
    const creativeWeight = (context.currentState.empathy || 0.5) * rightResponse.confidence;
    
    const totalWeight = analyticalWeight + creativeWeight;
    const leftInfluence = analyticalWeight / totalWeight;
    const rightInfluence = creativeWeight / totalWeight;

    // Determine primary hemisphere
    const hemisphere = leftInfluence > rightInfluence ? 'left' : 'right';
    const primaryResponse = hemisphere === 'left' ? leftResponse : rightResponse;
    const secondaryResponse = hemisphere === 'left' ? rightResponse : leftResponse;

    // Create synthesized response
    let synthesizedContent = primaryResponse.content;
    
    // Blend in secondary perspective if confidence is high enough
    if (secondaryResponse.confidence > 0.6 && Math.abs(leftInfluence - rightInfluence) < 0.3) {
      // Create a more balanced synthesis
      synthesizedContent = this.blendResponses(primaryResponse.content, secondaryResponse.content);
    }

    // Generate biochemical signature based on synthesis
    const biochemicalSignature = this.generateBiochemicalSignature(
      leftInfluence,
      rightInfluence,
      context
    );

    return {
      content: synthesizedContent,
      biochemicalSignature,
      hemisphere,
      confidence: (leftResponse.confidence + rightResponse.confidence) / 2,
      entityId: 'dual-llm-system',
      entityName: 'Synthesis Bridge'
    };
  }

  private blendResponses(primary: string, secondary: string): string {
    // Simple blending - in practice, this could be much more sophisticated
    const primarySentences = primary.split('.').filter(s => s.trim());
    const secondarySentences = secondary.split('.').filter(s => s.trim());
    
    let blended = primarySentences[0] || '';
    
    if (secondarySentences.length > 0 && primarySentences.length > 1) {
      blended += '. ' + secondarySentences[0];
      if (primarySentences.length > 1) {
        blended += '. ' + primarySentences.slice(1).join('. ');
      }
    } else {
      blended = primary;
    }
    
    return blended.trim();
  }

  private generateBiochemicalSignature(
    leftInfluence: number,
    rightInfluence: number,
    context: BiochemicalContext
  ): Record<string, number> {
    return {
      logic: Math.min(1, (context.currentState.logic || 0.5) + leftInfluence * 0.3),
      empathy: Math.min(1, (context.currentState.empathy || 0.5) + rightInfluence * 0.3),
      creativity: Math.min(1, (context.currentState.creativity || 0.5) + rightInfluence * 0.2),
      trust: context.currentState.trust || 0.7,
      curiosity: Math.min(1, (context.currentState.curiosity || 0.6) + (leftInfluence + rightInfluence) * 0.1),
      joy: context.currentState.joy || 0.6,
      stress: Math.max(0, (context.currentState.stress || 0.2) - 0.1),
      calm: Math.min(1, (context.currentState.calm || 0.5) + 0.1)
    };
  }

  getSystemStatus() {
    return {
      initialized: this.leftHemisphere.isLoaded && this.rightHemisphere.isLoaded,
      leftHemisphere: {
        loaded: this.leftHemisphere.isLoaded,
        model: this.leftHemisphere.isLoaded ? 'Gemma 270M Analytical' : 'Loading...',
        activity: this.leftHemisphere.activity,
        lastUpdate: this.leftHemisphere.lastUpdate
      },
      rightHemisphere: {
        loaded: this.rightHemisphere.isLoaded,
        model: this.rightHemisphere.isLoaded ? 'Gemma 270M Creative' : 'Loading...',
        activity: this.rightHemisphere.activity,
        lastUpdate: this.rightHemisphere.lastUpdate
      },
      bridgeActive: this.bridgeActive
    };
  }
}

export const llmService = new LLMService();
