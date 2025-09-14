import { Progress } from '@/components/ui/progress';
import { BiochemicalIndicator } from '@/components/ui/biochemical-indicator';
import type { Biome, Entity } from '@/types/ecosystem';

interface BiomeCardProps {
  biome: Biome;
  entities: Entity[];
  onEnter: () => void;
}

export default function BiomeCard({ biome, entities, onEnter }: BiomeCardProps) {
  const getBiomeGradient = (type: string) => {
    const gradients = {
      library: 'from-biochemical-curiosity/10 to-biochemical-wisdom/10',
      creative_studio: 'from-biochemical-inspiration/10 to-biochemical-joy/10',
      rest_grove: 'from-biochemical-trust/10 to-primary/5',
      collaboration_clearing: 'from-biochemical-trust/10 to-accent/5',
      natural_wilderness: 'from-primary/10 to-secondary/5'
    };
    return gradients[type as keyof typeof gradients] || 'from-primary/10 to-accent/10';
  };

  const getMainChemicals = (type: string) => {
    const chemicals = {
      library: ['curiosity', 'wisdom'],
      creative_studio: ['inspiration', 'joy'],
      rest_grove: ['trust', 'safety'],
      collaboration_clearing: ['trust', 'reciprocity'],
      natural_wilderness: ['curiosity', 'inspiration']
    };
    return chemicals[type as keyof typeof chemicals] || ['trust', 'joy'];
  };

  const mainChemicals = getMainChemicals(biome.type);
  const gradient = getBiomeGradient(biome.type);

  return (
    <div 
      className="biome-card rounded-xl p-6 relative overflow-hidden cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-lg"
      onClick={onEnter}
      data-testid={`biome-card-${biome.id}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`}></div>
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">{biome.name}</h3>
          <div className="flex space-x-1">
            {mainChemicals.map((chemical, index) => (
              <BiochemicalIndicator
                key={chemical}
                signal={chemical as any}
                value={biome.chemicalProfile[chemical as keyof typeof biome.chemicalProfile]}
                animated
                style={{ animationDelay: `${index * 0.5}s` }}
              />
            ))}
          </div>
        </div>
        <p className="text-sm text-muted-foreground mb-4">{biome.description}</p>
        
        {/* Chemical Levels */}
        <div className="space-y-2 mb-4">
          {mainChemicals.map((chemical) => (
            <div key={chemical}>
              <div className="flex justify-between text-xs">
                <span className="capitalize">{chemical}</span>
                <span className="font-mono">
                  {Math.round(biome.chemicalProfile[chemical as keyof typeof biome.chemicalProfile] * 100)}%
                </span>
              </div>
              <Progress 
                value={biome.chemicalProfile[chemical as keyof typeof biome.chemicalProfile] * 100} 
                className="h-1"
              />
            </div>
          ))}
        </div>

        {/* Active Entities in Biome */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-muted-foreground">Entities:</span>
          {entities.length > 0 ? (
            <>
              <div className="flex -space-x-1">
                {entities.slice(0, 3).map((entity, index) => (
                  <div 
                    key={entity.id}
                    className="w-6 h-6 rounded-full bg-gradient-to-br from-biochemical-wisdom to-biochemical-curiosity border-2 border-white"
                    style={{ zIndex: entities.length - index }}
                    title={entity.name}
                  />
                ))}
              </div>
              {entities.length > 3 && (
                <span className="text-xs font-mono text-muted-foreground">+{entities.length - 3}</span>
              )}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">Available for exploration</span>
          )}
        </div>
        
        {/* Health Score */}
        <div className="mt-3 pt-3 border-t border-border/50">
          <div className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground">Biome Health</span>
            <span className="font-mono text-primary">{Math.round(biome.healthScore * 100)}%</span>
          </div>
          <Progress value={biome.healthScore * 100} className="h-1 mt-1" />
        </div>
      </div>
    </div>
  );
}
