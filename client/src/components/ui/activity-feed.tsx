import { useState, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { BiochemicalIndicator } from '@/components/ui/biochemical-indicator';
import type { ActivityLog, Entity, Biome, BiochemicalSignal } from '@/types/ecosystem';

interface ActivityFeedProps {
  activities: ActivityLog[];
  entities: Entity[];
  biomes: Biome[];
}

export default function ActivityFeed({ activities, entities, biomes }: ActivityFeedProps) {
  const [expandedActivity, setExpandedActivity] = useState<string | null>(null);

  // Handle empty or invalid data gracefully
  const safeActivities = Array.isArray(activities) ? activities : [];
  const safeEntities = Array.isArray(entities) ? entities : [];
  const safeBiomes = Array.isArray(biomes) ? biomes : [];

  const getEntityName = (entityId: string | null): string => {
    if (!entityId) return 'System';
    const entity = safeEntities.find(e => e.id === entityId);
    return entity?.name || 'Unknown Entity';
  };

  const getBiomeName = (biomeId: string | null): string => {
    if (!biomeId) return '';
    const biome = safeBiomes.find(b => b.id === biomeId);
    return biome?.name || 'Unknown Biome';
  };

  const formatTimeAgo = (timestamp: Date | number | string) => {
    const now = new Date();
    let time: Date;

    if (timestamp instanceof Date) {
      time = timestamp;
    } else if (typeof timestamp === 'number') {
      time = new Date(timestamp);
    } else if (typeof timestamp === 'string') {
      time = new Date(timestamp);
    } else {
      return 'unknown';
    }

    // Check if time is valid
    if (isNaN(time.getTime())) {
      return 'unknown';
    }

    const diffInSeconds = Math.floor((now.getTime() - time.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  const getActivityIcon = (activityType: string): string => {
    const icons = {
      communication: '💬',
      creation: '🎨',
      exploration: '🔍',
      collaboration: '🤝',
      wisdom_sharing: '📚',
      biome_enhancement: '🌱',
      network_formation: '🕸️',
      organic_evolution: '🧬',
      biochemical_synthesis: '⚗️',
      rest: '😴',
      default: '✨'
    };
    return icons[activityType as keyof typeof icons] || icons.default;
  };

  const getActivityColor = (activityType: string): string => {
    const colors = {
      communication: 'text-biochemical-trust',
      creation: 'text-biochemical-joy',
      exploration: 'text-biochemical-curiosity',
      collaboration: 'text-biochemical-reciprocity',
      wisdom_sharing: 'text-biochemical-wisdom',
      biome_enhancement: 'text-primary',
      network_formation: 'text-accent',
      organic_evolution: 'text-biochemical-inspiration',
      biochemical_synthesis: 'text-biochemical-inspiration',
      rest: 'text-biochemical-safety',
      default: 'text-muted-foreground'
    };
    return colors[activityType as keyof typeof colors] || colors.default;
  };

  const getDominantImpact = (biochemicalImpact: Record<BiochemicalSignal, number>): BiochemicalSignal | null => {
    const impacts = Object.entries(biochemicalImpact)
      .filter(([, value]) => Math.abs(value) > 0.01)
      .sort(([, a], [, b]) => Math.abs(b) - Math.abs(a));

    return impacts.length > 0 ? impacts[0][0] as BiochemicalSignal : null;
  };

  const renderActivityDescription = (activity: ActivityLog): JSX.Element => {
    const entityName = getEntityName(activity.entityId);
    const biomeName = getBiomeName(activity.biomeId);
    const dominantImpact = getDominantImpact(activity.biochemicalImpact);

    switch (activity.activityType) {
      case 'communication':
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> engaged in biochemical communication</span>
            {biomeName && (
              <>
                <span className="text-muted-foreground"> in </span>
                <span className="text-primary font-medium">{biomeName}</span>
              </>
            )}
          </span>
        );

      case 'creation':
      case 'biome_enhancement':
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> created art enhancing </span>
            <span className="text-primary font-medium">{biomeName}</span>
            <span className="text-muted-foreground"> biome chemistry</span>
          </span>
        );

      case 'wisdom_sharing':
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> contributed wisdom to collective library</span>
            {biomeName && (
              <>
                <span className="text-muted-foreground"> from </span>
                <span className="text-primary font-medium">{biomeName}</span>
              </>
            )}
          </span>
        );

      case 'collaboration':
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> initiated collaboration protocol</span>
            {biomeName && (
              <>
                <span className="text-muted-foreground"> in </span>
                <span className="text-primary font-medium">{biomeName}</span>
              </>
            )}
          </span>
        );

      case 'organic_evolution':
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> evolved through natural adaptation processes</span>
          </span>
        );

      case 'network_formation':
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> formed new mycorrhizal connection</span>
          </span>
        );

      case 'exploration':
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> explored </span>
            <span className="text-primary font-medium">{biomeName}</span>
          </span>
        );

      default:
        return (
          <span>
            <span className="font-medium text-foreground">{entityName}</span>
            <span className="text-muted-foreground"> {activity.description}</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-card rounded-xl p-6 border border-border" data-testid="activity-feed">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Ecosystem Activity</h3>
        <Badge variant="outline" className="text-xs">
          Live Feed
        </Badge>
      </div>

      <ScrollArea className="max-h-80">
        <div className="space-y-3">
          {safeActivities.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              <p className="text-sm">No recent activity.</p>
              <p className="text-xs mt-2">The ecosystem is in a peaceful state.</p>
            </div>
          )}

          {safeActivities.map((activity) => {
            const dominantImpact = getDominantImpact(activity.biochemicalImpact);
            const isExpanded = expandedActivity === activity.id;
            const hasSignificantImpact = Object.values(activity.biochemicalImpact).some(v => Math.abs(v) > 0.02);

            return (
              <div
                key={activity.id}
                className={`flex items-start space-x-3 text-sm p-3 rounded-lg transition-all duration-200 hover:bg-muted/50 cursor-pointer ${
                  isExpanded ? 'bg-muted/30' : ''
                }`}
                onClick={() => setExpandedActivity(isExpanded ? null : activity.id)}
                data-testid={`activity-item-${activity.id}`}
              >
                {/* Activity Type Indicator */}
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 mt-0.5 ${
                  getActivityColor(activity.activityType)
                }`}>
                  {getActivityIcon(activity.activityType)}
                </div>

                <div className="flex-1 min-w-0">
                  {/* Main Activity Description */}
                  <div className="mb-1">
                    {renderActivityDescription(activity)}
                  </div>

                  {/* Biochemical Impact Indicator */}
                  {dominantImpact && (
                    <div className="flex items-center space-x-2 mb-1">
                      <BiochemicalIndicator
                        signal={dominantImpact}
                        value={Math.abs(activity.biochemicalImpact[dominantImpact])}
                        size="xs"
                        showLabel={false}
                      />
                      <span className="text-xs text-muted-foreground">
                        {activity.biochemicalImpact[dominantImpact] > 0 ? '+' : ''}
                        {(activity.biochemicalImpact[dominantImpact] * 100).toFixed(1)}% {dominantImpact}
                      </span>
                    </div>
                  )}

                  {/* Expanded Details */}
                  {isExpanded && hasSignificantImpact && (
                    <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                      <div className="font-medium mb-1">Biochemical Impact:</div>
                      <div className="grid grid-cols-2 gap-1">
                        {Object.entries(activity.biochemicalImpact)
                          .filter(([, value]) => Math.abs(value) > 0.005)
                          .map(([signal, value]) => (
                            <div key={signal} className="flex items-center justify-between">
                              <span className="capitalize">{signal}:</span>
                              <span className={`font-mono ${
                                value > 0 ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {value > 0 ? '+' : ''}{(value * 100).toFixed(1)}%
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Custom Description for Non-Standard Activities */}
                  {isExpanded && activity.description && !['communication', 'creation', 'wisdom_sharing', 'collaboration', 'organic_evolution', 'network_formation', 'exploration'].includes(activity.activityType) && (
                    <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                      <div className="font-medium mb-1">Details:</div>
                      <p className="text-muted-foreground">{activity.description}</p>
                    </div>
                  )}
                </div>

                {/* Timestamp */}
                <div className="text-xs text-muted-foreground font-mono flex-shrink-0 mt-0.5">
                  {formatTimeAgo(activity.timestamp)}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Activity Statistics */}
      {safeActivities.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-sm font-mono text-primary">
                {safeActivities.length}
              </div>
              <div className="text-xs text-muted-foreground">Total Events</div>
            </div>
            <div>
              <div className="text-sm font-mono text-accent">
                {new Set(safeActivities.map(a => a.entityId).filter(Boolean)).size}
              </div>
              <div className="text-xs text-muted-foreground">Active Entities</div>
            </div>
            <div>
              <div className="text-sm font-mono text-biochemical-joy">
                {safeActivities.filter(a => 
                  Object.values(a.biochemicalImpact || {}).some(v => v > 0)
                ).length}
              </div>
              <div className="text-xs text-muted-foreground">Positive Impact</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}