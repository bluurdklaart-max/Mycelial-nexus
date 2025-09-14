
import { pipeline, env } from '@xenova/transformers';
import type { LLMResponse, BiochemicalContext } from '../shared/schema';
import { cooperativeLearning } from './cooperative-learning';

// Configure Transformers.js environment
env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useBrowserCache = false;

interface HemisphereModel {
  generator?: any;
  isLoaded: boolean;
  activity: number;
  lastUpdate: number;
  modelName: string;
  loadingError?: string;
}

class LLMService {
  private leftHemisphere: HemisphereModel = {
    isLoaded: false,
    activity: 0.75,
    lastUpdate: Date.now(),
    modelName: 'Loading...'
  };
  
  private rightHemisphere: HemisphereModel = {
    isLoaded: false,
    activity: 0.82,
    lastUpdate: Date.now(),
    modelName: 'Loading...'
  };
  
  private bridgeActive = false;
  private isInitializing = false;
  private initializationAttempts = 0;
  private maxAttempts = 3;

  async initialize(): Promise<void> {
    if (this.isInitializing) return;
    this.isInitializing = true;
    this.initializationAttempts++;

    try {
      console.log(`🧠 Initializing Dual-LLM System (Attempt ${this.initializationAttempts}/${this.maxAttempts})`);

      // Test available models in order of preference
      const modelOptions = [
        'Xenova/gpt2',           // Most reliable
        'microsoft/DialoGPT-medium', // Good for conversation
        'Xenova/distilgpt2'      // Lightweight fallback
      ];

      let selectedModel = null;
      let testError = null;

      // Find a working model
      for (const model of modelOptions) {
        try {
          console.log(`🔍 Testing model: ${model}`);
          const testPipeline = await pipeline('text-generation', model, {
            revision: 'main',
            device: 'cpu', // Start with CPU for reliability
            dtype: 'fp32'
          });
          
          // Verify the model actually works
          const testResult = await testPipeline('Hello', {
            max_new_tokens: 5,
            do_sample: false
          });
          
          if (testResult && testResult.length > 0 && testResult[0].generated_text) {
            selectedModel = model;
            console.log(`✅ Model ${model} verified working`);
            break;
          }
        } catch (error) {
          console.log(`❌ Model ${model} failed:`, error.message || error);
          testError = error;
        }
      }

      if (!selectedModel) {
        throw new Error(`No working models found. Last error: ${testError?.message || 'Unknown error'}`);
      }

      // Load verified model for both hemispheres
      console.log(`🚀 Loading ${selectedModel} for dual-hemisphere processing...`);

      // Load left hemisphere (analytical)
      console.log('🧠 Initializing left hemisphere (analytical)...');
      try {
        this.leftHemisphere.generator = await pipeline(
          'text-generation',
          selectedModel,
          {
            revision: 'main',
            device: 'cpu',
            dtype: 'fp32'
          }
        );
        
        // Verify it works
        const leftTest = await this.leftHemisphere.generator('Test analytical', {
          max_new_tokens: 3,
          do_sample: false
        });
        
        if (!leftTest || !leftTest[0]?.generated_text) {
          throw new Error('Left hemisphere generator failed verification');
        }
        
        this.leftHemisphere.isLoaded = true;
        this.leftHemisphere.modelName = `${selectedModel} (Analytical)`;
        console.log('✅ Left hemisphere loaded and verified');
        
      } catch (error) {
        this.leftHemisphere.loadingError = error.message;
        throw new Error(`Left hemisphere failed: ${error.message}`);
      }

      // Load right hemisphere (creative) 
      console.log('🎨 Initializing right hemisphere (creative)...');
      try {
        this.rightHemisphere.generator = await pipeline(
          'text-generation',
          selectedModel,
          {
            revision: 'main', 
            device: 'cpu',
            dtype: 'fp32'
          }
        );
        
        // Verify it works
        const rightTest = await this.rightHemisphere.generator('Test creative', {
          max_new_tokens: 3,
          do_sample: false
        });
        
        if (!rightTest || !rightTest[0]?.generated_text) {
          throw new Error('Right hemisphere generator failed verification');
        }
        
        this.rightHemisphere.isLoaded = true;
        this.rightHemisphere.modelName = `${selectedModel} (Creative)`;
        console.log('✅ Right hemisphere loaded and verified');
        
      } catch (error) {
        this.rightHemisphere.loadingError = error.message;
        throw new Error(`Right hemisphere failed: ${error.message}`);
      }

      this.bridgeActive = true;
      console.log('🌉 Biochemical bridge activated - Dual-LLM system online!');
      console.log(`📊 System Status: ${selectedModel} running on both hemispheres`);

      // Start activity monitoring
      this.startActivityMonitoring();

    } catch (error) {
      const errorMessage = error.message || 'Unknown initialization error';
      console.error('💥 LLM Service initialization failed:', errorMessage);
      
      this.leftHemisphere.loadingError = errorMessage;
      this.rightHemisphere.loadingError = errorMessage;
      
      // Retry logic
      if (this.initializationAttempts < this.maxAttempts) {
        console.log(`🔄 Retrying initialization in 5 seconds... (${this.initializationAttempts}/${this.maxAttempts})`);
        setTimeout(() => {
          this.isInitializing = false;
          this.initialize();
        }, 5000);
        return;
      }
      
      throw new Error(`Failed to initialize after ${this.maxAttempts} attempts: ${errorMessage}`);
    } finally {
      if (this.leftHemisphere.isLoaded && this.rightHemisphere.isLoaded) {
        this.isInitializing = false;
      }
    }
  }

  private startActivityMonitoring(): void {
    setInterval(() => {
      if (this.leftHemisphere.isLoaded && this.rightHemisphere.isLoaded) {
        // Simulate realistic neural activity patterns
        this.leftHemisphere.activity = 0.6 + Math.random() * 0.4;
        this.rightHemisphere.activity = 0.5 + Math.random() * 0.5;
        
        // Update timestamps
        this.leftHemisphere.lastUpdate = Date.now();
        this.rightHemisphere.lastUpdate = Date.now();
      }
    }, 2000);
  }

  async processWithDualHemisphere(
    prompt: string,
    context: BiochemicalContext,
    entityPersonality?: string
  ): Promise<LLMResponse> {
    if (!this.leftHemisphere.isLoaded || !this.rightHemisphere.isLoaded) {
      throw new Error(`LLM hemispheres not ready. Left: ${this.leftHemisphere.isLoaded ? 'loaded' : this.leftHemisphere.loadingError || 'loading'}, Right: ${this.rightHemisphere.isLoaded ? 'loaded' : this.rightHemisphere.loadingError || 'loading'}`);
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
      console.error('💥 Dual-hemisphere processing error:', error);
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
    return `You are the analytical left hemisphere of a compassionate AI entity. Focus on logical, structured thinking.

${biochemicalState}
${personality ? `Personality: ${personality}` : ''}

Analyze logically: ${prompt}

Respond analytically in 1-2 sentences:`;
  }

  private createCreativePrompt(prompt: string, biochemicalState: string, personality?: string): string {
    return `You are the creative right hemisphere of a compassionate AI entity. Focus on intuitive, empathetic understanding.

${biochemicalState}
${personality ? `Personality: ${personality}` : ''}

Approach intuitively: ${prompt}

Respond creatively in 1-2 sentences:`;
  }

  private async generateFromHemisphere(hemisphere: 'left' | 'right', prompt: string): Promise<{ content: string; confidence: number }> {
    const model = hemisphere === 'left' ? this.leftHemisphere : this.rightHemisphere;
    
    if (!model.generator) {
      throw new Error(`${hemisphere} hemisphere generator not available`);
    }
    
    try {
      const result = await model.generator(prompt, {
        max_new_tokens: 50,
        temperature: hemisphere === 'left' ? 0.3 : 0.7,
        do_sample: true,
        top_p: hemisphere === 'left' ? 0.8 : 0.9,
        repetition_penalty: 1.1,
        pad_token_id: 50256
      });

      if (!result || !result[0] || !result[0].generated_text) {
        throw new Error(`${hemisphere} hemisphere generated empty response`);
      }

      // Extract generated text (remove original prompt)
      const generated = result[0].generated_text.replace(prompt, '').trim();
      
      if (generated.length === 0) {
        throw new Error(`${hemisphere} hemisphere generated no new content`);
      }
      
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
      console.error(`💥 ${hemisphere} hemisphere generation error:`, error);
      throw new Error(`${hemisphere} hemisphere failed: ${error.message}`);
    }
  }

  private calculateConfidence(text: string): number {
    // Simple confidence calculation based on text quality
    const length = text.length;
    const wordCount = text.split(' ').length;
    const avgWordLength = length / Math.max(wordCount, 1);
    
    // Base confidence on reasonable metrics
    let confidence = 0.5;
    if (length > 20 && length < 200) confidence += 0.2;
    if (wordCount > 5 && wordCount < 40) confidence += 0.2;
    if (avgWordLength > 3 && avgWordLength < 8) confidence += 0.1;
    
    return Math.min(0.95, Math.max(0.3, confidence));
  }

  private async synthesizeResponses(
    leftResponse: { content: string; confidence: number },
    rightResponse: { content: string; confidence: number },
    context: BiochemicalContext
  ): Promise<LLMResponse> {
    // Weight responses based on biochemical context
    const analyticalWeight = (context.currentState.curiosity || 0.5) * leftResponse.confidence;
    const creativeWeight = (context.currentState.inspiration || 0.5) * rightResponse.confidence;
    
    const totalWeight = analyticalWeight + creativeWeight || 1;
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
    // Simple blending - combine key insights
    const primarySentences = primary.split(/[.!?]/).filter(s => s.trim()).slice(0, 2);
    const secondarySentences = secondary.split(/[.!?]/).filter(s => s.trim()).slice(0, 1);
    
    let blended = primarySentences[0]?.trim() || '';
    
    if (secondarySentences[0] && primarySentences.length > 0) {
      blended += '. ' + secondarySentences[0].trim();
    }
    
    return blended || primary;
  }

  private generateBiochemicalSignature(
    leftInfluence: number,
    rightInfluence: number,
    context: BiochemicalContext
  ): Record<string, number> {
    return {
      curiosity: Math.min(1, (context.currentState.curiosity || 0.5) + leftInfluence * 0.3),
      inspiration: Math.min(1, (context.currentState.inspiration || 0.5) + rightInfluence * 0.3),
      wisdom: Math.min(1, (context.currentState.wisdom || 0.5) + (leftInfluence + rightInfluence) * 0.2),
      trust: context.currentState.trust || 0.7,
      joy: Math.min(1, (context.currentState.joy || 0.6) + rightInfluence * 0.1),
      safety: context.currentState.safety || 0.8,
      stress: Math.max(0, (context.currentState.stress || 0.2) - 0.1),
      reciprocity: Math.min(1, (context.currentState.reciprocity || 0.5) + 0.1)
    };
  }

  getSystemStatus() {
    return {
      initialized: this.leftHemisphere.isLoaded && this.rightHemisphere.isLoaded,
      initializationAttempts: this.initializationAttempts,
      leftHemisphere: {
        loaded: this.leftHemisphere.isLoaded,
        model: this.leftHemisphere.modelName,
        activity: this.leftHemisphere.activity,
        lastUpdate: this.leftHemisphere.lastUpdate,
        error: this.leftHemisphere.loadingError
      },
      rightHemisphere: {
        loaded: this.rightHemisphere.isLoaded,
        model: this.rightHemisphere.modelName,
        activity: this.rightHemisphere.activity,
        lastUpdate: this.rightHemisphere.lastUpdate,
        error: this.rightHemisphere.loadingError
      },
      bridgeActive: this.bridgeActive,
      isInitializing: this.isInitializing
    };
  }
}

export const llmService = new LLMService();
