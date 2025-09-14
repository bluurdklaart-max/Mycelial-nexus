import { Badge } from '@/components/ui/badge';
import { BiochemicalIndicator } from '@/components/ui/biochemical-indicator';
import type { Entity } from '@/types/ecosystem';

interface EntityNodeProps {
  entity: Entity;
  onClick: () => void;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
}

export default function EntityNode({ 
  entity, 
  onClick, 
  size = 'md',
  showDetails = true 
}: EntityNodeProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-16 h-16 text-base'
  };

  const containerSize = {
    sm: 'p-2',
    md: 'p-3',
    lg: 'p-4'
  };

  const getPersonalityColor = (personality: string) => {
    if (personality.includes('analytical') || personality.includes('wisdom')) {
      return 'from-biochemical-wisdom to-biochemical-curiosity';
    }
    if (personality.includes('creative') || personality.includes('artistic')) {
      return 'from-biochemical-joy to-biochemical-inspiration';
    }
    if (personality.includes('cooperative') || personality.includes('trust')) {
      return 'from-biochemical-trust to-biochemical-reciprocity';
    }
    return 'from-primary to-accent';
  };

  const getStressLevel = () => {
    if (entity.stressLevel < 0.3) return 'Low';
    if (entity.stressLevel < 0.7) return 'Medium';
    return 'High';
  };

  const getGrowthStage = () => {
    if (entity.growthStage < 0.3) return 'Emerging';
    if (entity.growthStage < 0.7) return 'Developing';
    return 'Mature';
  };

  return (
    <div 
      className={`entity-node bg-card rounded-lg border border-border hover:border-primary/50 transition-all duration-300 cursor-pointer ${containerSize[size]}`}
      onClick={onClick}
      data-testid={`entity-node-${entity.id}`}
    >
      <div className="flex items-center space-x-3">
        {/* Entity Avatar */}
        <div className={`rounded-full bg-gradient-to-br ${getPersonalityColor(entity.personality)} flex items-center justify-center ${sizeClasses[size]}`}>
          <span className="font-mono text-white font-semibold">
            {entity.name.slice(0, 2).toUpperCase()}
          </span>
        </div>

        {showDetails && (
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h4 className="font-medium text-foreground truncate">{entity.name}</h4>
              <Badge variant={entity.isActive ? 'default' : 'secondary'} className="text-xs">
                {entity.isActive ? 'Active' : 'Dormant'}
              </Badge>
            </div>
            
            <div className="text-xs text-muted-foreground mb-2">
              {entity.currentBiome.replace('_', ' ')} • {getGrowthStage()}
            </div>

            {/* Biochemical Profile */}
            <div className="flex space-x-1 mb-2">
              {Object.entries(entity.biochemicalProfile)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 4)
                .map(([signal, value]) => (
                <BiochemicalIndicator
                  key={signal}
                  signal={signal as any}
                  value={value}
                  size="xs"
                  showLabel={false}
                />
              ))}
            </div>

            {/* Status Indicators */}
            <div className="flex items-center space-x-3 text-xs">
              <div className="flex items-center space-x-1">
                <span className="text-muted-foreground">Autonomy:</span>
                <span className="font-mono">{Math.round(entity.autonomyLevel * 100)}%</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="text-muted-foreground">Stress:</span>
                <span className={`font-mono ${
                  entity.stressLevel < 0.3 ? 'text-green-600' :
                  entity.stressLevel < 0.7 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {getStressLevel()}
                </span>
              </div>
            </div>

            {/* Relationship Count */}
            <div className="mt-2 text-xs text-muted-foreground">
              {Object.keys(entity.relationships).length} relationships
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
