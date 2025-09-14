import { useState, useEffect } from 'react';
import type { LLMResponse, BiochemicalContext } from '@/types/ecosystem';
import type { BiochemicalSignal } from '@shared/schema';
import { llmService } from '@/services/llm-service';

interface UseLLMReturn {
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;
  generateResponse: (prompt: string, context: BiochemicalContext, hemisphere?: 'left' | 'right' | 'bridge') => Promise<LLMResponse | null>;
  leftHemisphereActivity: number;
  rightHemisphereActivity: number;
  bridgeActive: boolean;
}

export function useLLM(): UseLLMReturn {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leftHemisphereActivity, setLeftHemisphereActivity] = useState(0.75);
  const [rightHemisphereActivity, setRightHemisphereActivity] = useState(0.82);
  const [bridgeActive, setBridgeActive] = useState(true);

  useEffect(() => {
    const loadModels = async () => {
      setIsLoading(true);
      setError(null);

      try {
        console.log('Initializing LLM service...');
        await llmService.initialize();

        setIsLoaded(true);
        console.log('LLM service initialized successfully');

        // Update activity levels from backend
        const updateStatus = async () => {
          try {
            const status = await llmService.getSystemStatus();
            if (status.initialized) {
              setLeftHemisphereActivity(status.leftHemisphere.activity || 0.75);
              setRightHemisphereActivity(status.rightHemisphere.activity || 0.82);
              setBridgeActive(status.bridgeActive !== false);
            }
          } catch (err) {
            console.error('Failed to update LLM status:', err);
          }
        };

        // Update status every 3 seconds
        updateStatus();
        const interval = setInterval(updateStatus, 3000);

        return () => clearInterval(interval);

      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        setError(`Failed to load LLM service: ${errorMessage}`);
        console.error('LLM loading error:', err);
        console.error('Error details:', {
          name: err?.name,
          message: errorMessage,
          stack: err?.stack?.slice(0, 200)
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadModels();
  }, []);

  const generateResponse = async (
    prompt: string,
    context: BiochemicalContext,
    hemisphere: 'left' | 'right' | 'bridge' = 'bridge'
  ): Promise<LLMResponse | null> => {
    if (!isLoaded) {
      setError('LLM service not yet loaded');
      return null;
    }

    try {
      setError(null);
      const response = await llmService.processWithDualHemisphere(prompt, context);
      return response;
    } catch (err) {
      setError(`Error generating response: ${err}`);
      return null;
    }
  };

  return {
    isLoaded,
    isLoading,
    error,
    generateResponse,
    leftHemisphereActivity,
    rightHemisphereActivity,
    bridgeActive
  };
}