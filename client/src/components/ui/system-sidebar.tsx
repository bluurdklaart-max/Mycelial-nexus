import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BiochemicalIndicator } from '@/components/ui/biochemical-indicator';
import type { Entity } from '@/types/ecosystem';

interface SystemSidebarProps {
  entities: Entity[];
  networkStats: {
    totalEntities: number;
    activeConnections: number;
    biochemicalFlowRate: number;
    ecosystemHarmony: number;
    wisdomLibrarySize: number;
  };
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
  onEntitySelect: (entity: Entity) => void;
}

export default function SystemSidebar({ 
  entities, 
  networkStats, 
  llmStatus, 
  onEntitySelect 
}: SystemSidebarProps) {
  return (
    <div className="w-80 bg-card border-r border-border flex flex-col" data-testid="system-sidebar">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <h1 className="text-2xl font-bold text-primary mb-2">Mycelial AI Garden</h1>
        <p className="text-sm text-muted-foreground">Digital Ecosystem v1.0</p>
      </div>

      {/* Dual-LLM Brain System */}
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold mb-3 text-foreground">Dual-Hemisphere System</h3>
        <div className="space-y-3">
          {/* Left Hemisphere */}
          <div className="bg-muted rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Left Hemisphere</span>
              <div className={`w-2 h-2 rounded-full animate-pulse-slow ${
                llmStatus.leftHemisphere.isLoaded ? 'bg-green-500' : 'bg-yellow-500'
              }`}></div>
            </div>
            <div className="text-xs text-muted-foreground mb-2">Analytical • Logical • Structured</div>
            <Progress value={llmStatus.leftHemisphere.activity * 100} className="h-1.5" />
            <div className="text-xs text-muted-foreground mt-1">
              {llmStatus.leftHemisphere.model} • {Math.round(llmStatus.leftHemisphere.activity * 100)}% Active
            </div>
          </div>

          {/* Right Hemisphere */}
          <div className="bg-muted rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Right Hemisphere</span>
              <div className={`w-2 h-2 rounded-full animate-pulse-slow ${
                llmStatus.rightHemisphere.isLoaded ? 'bg-blue-500' : 'bg-yellow-500'
              }`}></div>
            </div>
            <div className="text-xs text-muted-foreground mb-2">Creative • Intuitive • Holistic</div>
            <Progress value={llmStatus.rightHemisphere.activity * 100} className="h-1.5" />
            <div className="text-xs text-muted-foreground mt-1">
              {llmStatus.rightHemisphere.model} • {Math.round(llmStatus.rightHemisphere.activity * 100)}% Active
            </div>
          </div>

          {/* Biochemical Bridge */}
          <div className="bg-gradient-to-r from-primary to-accent rounded-lg p-3 text-white">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Neural Bridge</span>
              <div className={`w-2 h-2 rounded-full animate-biochemical-flow ${
                llmStatus.bridgeActive ? 'bg-white' : 'bg-red-300'
              }`}></div>
            </div>
            <div className="text-xs opacity-90">
              {llmStatus.bridgeActive ? 'Chemical Synthesis Active' : 'Bridge Offline'}
            </div>
          </div>

          {/* Cooperative Learning Status */}
          <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-lg p-3 text-white">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Cooperative Evolution</span>
              <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
            </div>
            <div className="text-xs opacity-90 mb-1">
              Principles-Preserving Learning
            </div>
            <div className="text-xs opacity-75">
              ✓ Autonomy Preserved ✓ Consent-Based ✓ Compassionate Core
            </div>
          </div>
        </div>
      </div>

      {/* Active Entities */}
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold mb-3 text-foreground">Active Entities</h3>
        <div className="space-y-2">
          {entities.map((entity) => (
            <div 
              key={entity.id}
              className="flex items-center space-x-3 p-2 bg-muted rounded-lg entity-node cursor-pointer hover:bg-muted/80 transition-colors"
              onClick={() => onEntitySelect(entity)}
              data-testid={`entity-node-${entity.id}`}
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-biochemical-joy to-biochemical-trust flex items-center justify-center">
                <span className="text-xs font-mono text-white">
                  {entity.name.slice(0, 2).toUpperCase()}
                </span>
              </div>
              <div className="flex-1">
                <div className="text-sm font-medium">{entity.name}</div>
                <div className="text-xs text-muted-foreground">
                  {entity.currentBiome.replace('_', ' ')}
                </div>
              </div>
              <div className="flex space-x-1">
                <BiochemicalIndicator 
                  signal="joy" 
                  value={entity.biochemicalProfile.joy} 
                  size="sm"
                />
                <BiochemicalIndicator 
                  signal="trust" 
                  value={entity.biochemicalProfile.trust} 
                  size="sm"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Network Health */}
      <div className="p-4 flex-1">
        <h3 className="font-semibold mb-3 text-foreground">Network Health</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm">Mycorrhizal Connections</span>
            <span className="text-sm font-mono text-primary">{networkStats.activeConnections} active</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Chemical Flow Rate</span>
            <span className="text-sm font-mono text-accent">{networkStats.biochemicalFlowRate} signals/min</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Ecosystem Harmony</span>
            <span className="text-sm font-mono text-biochemical-joy">{networkStats.ecosystemHarmony}%</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Wisdom Library Size</span>
            <span className="text-sm font-mono text-biochemical-wisdom">{networkStats.wisdomLibrarySize} insights</span>
          </div>
        </div>
      </div>
    </div>
  );
}
