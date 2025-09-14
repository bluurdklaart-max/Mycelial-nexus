import type { 
  Entity, 
  Biome, 
  NetworkConnection, 
  ActivityLog, 
  WisdomEntry,
  BiochemicalSignal,
  ChatMessage,
  WebSocketMessage 
} from "@shared/schema";

export interface EcosystemState {
  entities: Entity[];
  biomes: Biome[];
  networkConnections: NetworkConnection[];
  recentActivity: ActivityLog[];
  wisdomEntries: WisdomEntry[];
  isConnected: boolean;
  llmStatus: {
    leftHemisphere: {
      isLoaded: boolean;
      activity: number;
      model: string;
    };
    rightHemisphere: {
      isLoaded: boolean;
      activity: number;
      model: string;
    };
    bridgeActive: boolean;
  };
}

export interface LLMResponse {
  content: string;
  biochemicalSignature: Record<BiochemicalSignal, number>;
  hemisphere: 'left' | 'right' | 'bridge';
  confidence: number;
}

export interface BiochemicalContext {
  currentState: Record<BiochemicalSignal, number>;
  previousState: Record<BiochemicalSignal, number>;
  trend: Record<BiochemicalSignal, 'rising' | 'stable' | 'falling'>;
  dominantSignals: BiochemicalSignal[];
}

export type {
  Entity,
  Biome,
  NetworkConnection,
  ActivityLog,
  WisdomEntry,
  BiochemicalSignal,
  ChatMessage,
  WebSocketMessage
};
