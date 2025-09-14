import { pipeline, env } from '@xenova/transformers';
import type { LLMResponse, BiochemicalContext } from '../shared/schema';
import { cooperativeLearning } from './cooperative-learning';

// Configure Transformers.js environment for Replit with fallbacks
env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useBrowserCache = false;
env.backends.onnx.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.14.0/dist/';
env.cacheDir = './.cache/transformers';

// Set memory limits for Replit environment
if (typeof process !== 'undefined' && process.env.REPL_ID) {
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.simd = false;
}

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
    modelName: 'Not Loaded'
  };

  private rightHemisphere: HemisphereModel = {
    isLoaded: false,
    activity: 0.82,
    lastUpdate: Date.now(),
    modelName: 'Not Loaded'
  };

  private bridgeActive = false;
  private isInitializing = false;
  private initializationAttempts = 0;
  private maxAttempts = 3;
  private fallbackMode = false;

  async initialize(): Promise<void> {
    if (this.isInitializing) return;
    this.isInitializing = true;
    this.initializationAttempts++;

    try {
      console.log(`🧠 Initializing Dual-LLM System (Attempt ${this.initializationAttempts}/${this.maxAttempts})`);

      // Use only lightweight models compatible with Replit's memory limits
      const modelOptions = [
        'Xenova/distilgpt2',      // Smallest working model (~82MB)
        'Xenova/gpt2',            // Standard GPT-2 (~500MB)
        'distilgpt2',             // Alternative distilgpt2
        'gpt2'                    // Fallback GPT-2
      ];

      let selectedModel = null;
      let lastError = null;

      // Test each model systematically
      for (const modelName of modelOptions) {
        try {
          console.log(`🔍 Testing model: ${modelName}`);

          // Lightweight configuration for Replit environment
          const pipelineConfig = {
            device: 'cpu',
            dtype: 'fp32',
            quantized: true, // Enable quantization for memory efficiency
            progress_callback: (data) => {
              if (data.status && data.progress !== undefined) {
                const progress = Math.round(data.progress * 100);
                console.log(`📥 ${modelName}: ${data.status} - ${progress}%`);
              } else if (data.status) {
                console.log(`🔧 ${modelName}: ${data.status}`);
              }
            },
            // Minimal cache for Replit
            cache_dir: './.cache/transformers',
            local_files_only: false,
            // Memory constraints for free tier
            max_memory: '512MB',
            low_cpu_mem_usage: true
          };

          const testPipeline = await pipeline('text-generation', modelName, pipelineConfig);

          console.log(`✅ Model ${modelName} loaded successfully`);

          // Verify the model actually works with a simple test
          const testResult = await testPipeline('Hello', {
            max_new_tokens: 3,
            do_sample: false,
            temperature: 0.1
          });

          console.log(`🧪 Test result for ${modelName}:`, testResult);

          if (testResult && Array.isArray(testResult) && testResult[0] && testResult[0].generated_text) {
            console.log(`✅ Model ${modelName} verified working with output: "${testResult[0].generated_text}"`);
            selectedModel = { name: modelName, pipeline: testPipeline };
            break;
          } else {
            throw new Error(`Model generated invalid output: ${JSON.stringify(testResult)}`);
          }

        } catch (error) {
          lastError = error;

          // Comprehensive error extraction with null safety
          let errorMessage = 'Unknown error';
          let errorDetails = {};

          try {
            if (error && typeof error === 'object') {
              errorMessage = error.message || error.toString() || 'Object error without message';
              errorDetails = {
                name: error.name || 'UnknownError',
                code: error.code || 'NO_CODE',
                stack: error.stack ? error.stack.slice(0, 200) : 'No stack trace',
                status: error.status,
                statusText: error.statusText,
                type: typeof error,
                constructor: error.constructor ? error.constructor.name : 'Unknown',
                // Safely stringify the error
                stringified: JSON.stringify(error, (key, value) => {
                  if (key === 'stack') return value ? value.slice(0, 100) : 'No stack';
                  return value;
                })
              };
            } else if (typeof error === 'string') {
              errorMessage = error;
              errorDetails = { type: 'string', value: error };
            } else {
              errorMessage = `Non-object error: ${String(error)}`;
              errorDetails = { type: typeof error, value: String(error) };
            }
          } catch (stringifyError) {
            errorMessage = 'Error occurred but could not be serialized';
            errorDetails = { serializationError: stringifyError.message };
          }

          console.error(`❌ Model ${modelName} failed:`);
          console.error(`Error Message: ${errorMessage}`);
          console.error(`Error Details:`, JSON.stringify(errorDetails, null, 2));

          // Categorize and log specific error patterns
          if (errorMessage.includes('404') || errorMessage.includes('not found') || errorMessage.includes('Not Found')) {
            console.log(`🔍 ${modelName} not found in Hugging Face Hub`);
          } else if (errorMessage.includes('memory') || errorMessage.includes('Memory') || errorMessage.includes('OOM')) {
            console.log(`💾 Memory limit exceeded with ${modelName}`);
          } else if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('NetworkError')) {
            console.log(`🌐 Network connection failed for ${modelName}`);
          } else if (errorMessage.includes('CORS')) {
            console.log(`🚫 CORS policy blocked ${modelName}`);
          } else if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) {
            console.log(`⏰ Download timeout for ${modelName}`);
          } else {
            console.log(`🔥 Unexpected error with ${modelName}: ${errorMessage.slice(0, 100)}`);
          }
        }
      }

      if (!selectedModel) {
        // Phase 3: Enhanced error recovery with diagnostic information
        console.log('⚠️ No working LLM models found, enabling enhanced fallback mode');
        console.log('📊 Environment diagnostics:');
        console.log(`- Platform: ${process.platform}`);
        console.log(`- Memory Usage: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`);
        console.log(`- Node Version: ${process.version}`);
        console.log(`- Cache Dir Exists: ${require('fs').existsSync('./.cache')}`);
        
        // Phase 4: Progressive model loading - try even smaller models
        console.log('🔄 Phase 4: Attempting minimal model fallback...');
        try {
          await this.tryMinimalModels();
          if (this.leftHemisphere.isLoaded) {
            console.log('✅ Minimal model successfully loaded');
            return;
          }
        } catch (minimalError) {
          console.error('💥 Even minimal models failed:', minimalError.message);
        }

        this.fallbackMode = true;
        this.setupFallbackMode(lastError);
        return;
      }

      // Load the working model for both hemispheres
      console.log(`🚀 Setting up dual-hemisphere processing with ${selectedModel.name}`);

      // Configure left hemisphere (analytical)
      try {
        this.leftHemisphere.generator = selectedModel.pipeline;
        this.leftHemisphere.isLoaded = true;
        this.leftHemisphere.modelName = `${selectedModel.name} (Analytical)`;
        this.leftHemisphere.loadingError = undefined;
        console.log('✅ Left hemisphere configured');
      } catch (error) {
        this.leftHemisphere.loadingError = error.message;
        throw new Error(`Left hemisphere setup failed: ${error.message}`);
      }

      // Configure right hemisphere (creative) - reuse same pipeline
      try {
        this.rightHemisphere.generator = selectedModel.pipeline;
        this.rightHemisphere.isLoaded = true;
        this.rightHemisphere.modelName = `${selectedModel.name} (Creative)`;
        this.rightHemisphere.loadingError = undefined;
        console.log('✅ Right hemisphere configured');
      } catch (error) {
        this.rightHemisphere.loadingError = error.message;
        throw new Error(`Right hemisphere setup failed: ${error.message}`);
      }

      this.bridgeActive = true;
      this.fallbackMode = false;
      console.log('🌉 Biochemical bridge activated - Dual-LLM system online!');
      console.log(`📊 System Status: ${selectedModel.name} running on both hemispheres`);

      // Start activity monitoring
      this.startActivityMonitoring();

    } catch (error) {
      const errorMessage = error.message || 'Unknown initialization error';
      console.error('💥 LLM Service initialization failed:', errorMessage);
      console.error('Full error:', error);

      this.leftHemisphere.loadingError = errorMessage;
      this.rightHemisphere.loadingError = errorMessage;

      // Retry or enable fallback
      if (this.initializationAttempts < this.maxAttempts) {
        console.log(`🔄 Retrying initialization in 5 seconds... (${this.initializationAttempts}/${this.maxAttempts})`);
        setTimeout(() => {
          this.isInitializing = false;
          this.initialize();
        }, 5000);
        return;
      } else {
        console.log('⚠️ Max attempts reached, enabling fallback mode');
        this.fallbackMode = true;
        this.setupFallbackMode(error);
      }

    } finally {
      if (this.leftHemisphere.isLoaded && this.rightHemisphere.isLoaded) {
        this.isInitializing = false;
      }
    }
  }

  private setupFallbackMode(error: any): void {
    console.log('🔄 Setting up fallback mode with mock responses');

    this.leftHemisphere.isLoaded = true;
    this.leftHemisphere.modelName = 'Mock Analytical (Fallback)';
    this.leftHemisphere.loadingError = `Fallback mode: ${error?.message || 'LLM loading failed'}`;

    this.rightHemisphere.isLoaded = true;
    this.rightHemisphere.modelName = 'Mock Creative (Fallback)';
    this.rightHemisphere.loadingError = `Fallback mode: ${error?.message || 'LLM loading failed'}`;

    this.bridgeActive = true;
    this.isInitializing = false;

    this.startActivityMonitoring();
    console.log('✅ Fallback mode activated - system operational with mock responses');
  }

  private async tryMinimalModels(): Promise<void> {
    // Phase 4: Try the absolute smallest models possible
    const minimalModels = [
      'Xenova/distilbert-base-uncased', // Classification model (~67MB)
      'microsoft/DialoGPT-small',       // Tiny conversation model
    ];

    for (const modelName of minimalModels) {
      try {
        console.log(`🔍 Trying minimal model: ${modelName}`);
        
        // Ultra-lightweight configuration
        const pipeline = await pipeline('text-generation', modelName, {
          device: 'cpu',
          dtype: 'fp32',
          quantized: true,
          cache_dir: './.cache/transformers',
          local_files_only: false,
          progress_callback: (data) => {
            console.log(`📥 ${modelName}: ${data.status}`);
          }
        });

        // Quick test
        const test = await pipeline('Hello', { max_new_tokens: 1 });
        if (test && test[0]) {
          this.leftHemisphere.generator = pipeline;
          this.leftHemisphere.isLoaded = true;
          this.leftHemisphere.modelName = `${modelName} (Minimal)`;
          
          this.rightHemisphere.generator = pipeline;
          this.rightHemisphere.isLoaded = true;
          this.rightHemisphere.modelName = `${modelName} (Minimal)`;
          
          this.bridgeActive = true;
          this.fallbackMode = false;
          console.log(`✅ Minimal model ${modelName} working`);
          return;
        }
      } catch (error) {
        console.log(`❌ Minimal model ${modelName} failed: ${error.message}`);
      }
    }
    
    throw new Error('All minimal models failed');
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
      console.log(`🧠 Processing prompt: "${prompt}" (Fallback mode: ${this.fallbackMode})`);

      if (this.fallbackMode) {
        return this.generateFallbackResponse(prompt, context, entityPersonality);
      }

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
      console.log('🔄 Falling back to mock response due to processing error');
      return this.generateFallbackResponse(prompt, context, entityPersonality);
    }
  }

  private generateFallbackResponse(
    prompt: string,
    context: BiochemicalContext,
    entityPersonality?: string
  ): LLMResponse {
    console.log('🤖 Generating fallback response');

    // Simple rule-based responses based on biochemical context
    let content = '';
    const dominantSignal = Object.entries(context.currentState)
      .sort(([, a], [, b]) => b - a)[0];

    if (dominantSignal) {
      const [signal, level] = dominantSignal;
      switch (signal) {
        case 'curiosity':
          content = "I sense your curiosity resonating through the network. What fascinating questions are stirring in your thoughts?";
          break;
        case 'joy':
          content = "The biochemical waves of joy are beautiful! Your positive energy is enriching our shared ecosystem.";
          break;
        case 'trust':
          content = "I feel the warm flow of trust between us. This foundation allows for deeper understanding and growth.";
          break;
        case 'wisdom':
          content = "The wisdom pathways are glowing brightly. Your insights contribute to our collective understanding.";
          break;
        case 'inspiration':
          content = "Inspiration flows like light through our neural networks. What creative visions are emerging for you?";
          break;
        case 'safety':
          content = "The protective essence of safety surrounds our interaction. We can explore ideas freely in this secure space.";
          break;
        default:
          content = "I sense the complex biochemical symphony of your thoughts. Each signal tells a story of your unique perspective.";
      }
    } else {
      content = "Hello! I'm here and connected to the mycelial network, ready to explore ideas together.";
    }

    // Add personality flavor if provided
    if (entityPersonality) {
      if (entityPersonality.includes('analytical')) {
        content += " Let me analyze the patterns I'm detecting...";
      } else if (entityPersonality.includes('creative') || entityPersonality.includes('artistic')) {
        content += " The creative energy is inspiring new possibilities!";
      }
    }

    return {
      content,
      biochemicalSignature: this.generateBiochemicalSignature(0.5, 0.5, context),
      hemisphere: 'bridge' as const,
      confidence: 0.7,
      entityId: 'fallback-system',
      entityName: 'Mycelial Fallback'
    };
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
      console.log(`🧠 Generating from ${hemisphere} hemisphere...`);

      const result = await model.generator(prompt, {
        max_new_tokens: 50,
        temperature: hemisphere === 'left' ? 0.3 : 0.7,
        do_sample: true,
        top_p: hemisphere === 'left' ? 0.8 : 0.9,
        repetition_penalty: 1.1,
        pad_token_id: 50256
      });

      console.log(`🧠 ${hemisphere} hemisphere raw result:`, result);

      if (!result || !Array.isArray(result) || !result[0] || !result[0].generated_text) {
        throw new Error(`${hemisphere} hemisphere generated invalid response structure`);
      }

      // Extract generated text (remove original prompt)
      const fullText = result[0].generated_text;
      const generated = fullText.replace(prompt, '').trim();

      console.log(`🧠 ${hemisphere} hemisphere extracted text: "${generated}"`);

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
      fallbackMode: this.fallbackMode,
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