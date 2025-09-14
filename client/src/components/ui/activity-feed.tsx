import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Activity, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ActivityLog } from '@/types/ecosystem';

interface ActivityFeedProps {
  activities: ActivityLog[];
  className?: string;
}

export default function ActivityFeed({ activities, className }: ActivityFeedProps) {
  const [filteredActivities, setFilteredActivities] = React.useState<ActivityLog[]>([]);
  const [filterType, setFilterType] = React.useState<string>('all');
  const [isAutoRefresh, setIsAutoRefresh] = React.useState(true);

  // Dynamic activity filtering
  React.useEffect(() => {
    let filtered = activities;

    if (filterType !== 'all') {
      filtered = activities.filter(activity => activity.activityType === filterType);
    }

    // Sort by timestamp (most recent first)
    filtered = filtered.sort((a, b) => {
      const dateA = new Date(a.timestamp).getTime();
      const dateB = new Date(b.timestamp).getTime();
      return dateB - dateA;
    });

    setFilteredActivities(filtered);
  }, [activities, filterType]);

  // Get unique activity types for filtering
  const activityTypes = React.useMemo(() => {
    const types = new Set(activities.map(a => a.activityType));
    return Array.from(types);
  }, [activities]);

  // Calculate biochemical impact intensity for visual indicators
  const getImpactIntensity = (impact: Record<string, number>): number => {
    const values = Object.values(impact);
    return values.reduce((sum, val) => sum + Math.abs(val), 0) / values.length;
  };

  // Get dominant biochemical signal from impact
  const getDominantSignal = (impact: Record<string, number>): { signal: string; value: number } => {
    const entries = Object.entries(impact);
    const dominant = entries.reduce((max, [signal, value]) => 
      Math.abs(value) > Math.abs(max.value) ? { signal, value } : max,
      { signal: entries[0][0], value: entries[0][1] }
    );
    return dominant;
  };

  // Activity type color mapping
  const getActivityColor = (activityType: string): string => {
    const colorMap: Record<string, string> = {
      communication: 'bg-blue-500',
      biochemical_evolution: 'bg-green-500',
      organic_evolution: 'bg-purple-500',
      network_formation: 'bg-yellow-500',
      biome_migration: 'bg-cyan-500',
      wisdom_creation: 'bg-orange-500',
      dynamic_update: 'bg-pink-500',
      collaboration: 'bg-indigo-500'
    };
    return colorMap[activityType] || 'bg-gray-500';
  };

  // Function to format timestamps relative to the current time
  function formatTimeAgo(timestamp: Date | string | number): string {
    const now = new Date();
    const date = new Date(timestamp);

    if (isNaN(date.getTime())) {
      return 'Unknown time';
    }

    const diff = now.getTime() - date.getTime();

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    if (seconds > 0) return `${seconds}s ago`;
    return 'Just now';
  }

  return (
    <Card className={cn("h-full flex flex-col", className)}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center space-x-2">
            <Activity className="w-5 h-5" />
            <span>Ecosystem Activity</span>
            <Badge variant="secondary" className="ml-2">
              {filteredActivities.length}
            </Badge>
          </CardTitle>

          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsAutoRefresh(!isAutoRefresh)}
              className={cn("p-2", isAutoRefresh && "bg-green-100 dark:bg-green-900")}
            >
              <RefreshCw className={cn("w-4 h-4", isAutoRefresh && "animate-spin")} />
            </Button>
          </div>
        </div>

        {/* Activity Type Filter */}
        <div className="flex flex-wrap gap-1 mt-3">
          <Button
            variant={filterType === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterType('all')}
            className="text-xs"
          >
            All
          </Button>
          {activityTypes.map((type) => (
            <Button
              key={type}
              variant={filterType === type ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType(type)}
              className="text-xs capitalize"
            >
              {type.replace('_', ' ')}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto space-y-3 pr-2">
          {filteredActivities.length === 0 ? (
            <div className="text-center py-8">
              <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-sm text-muted-foreground">
                {filterType === 'all' ? 'No recent activity detected' : `No ${filterType.replace('_', ' ')} activity`}
              </p>
            </div>
          ) : (
            filteredActivities.map((activity) => {
              const dominantSignal = getDominantSignal(activity.biochemicalImpact);
              const impactIntensity = getImpactIntensity(activity.biochemicalImpact);

              return (
                <div
                  key={activity.id}
                  className="group relative p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-all duration-200 border border-transparent hover:border-border"
                >
                  {/* Activity Type Indicator */}
                  <div className="flex items-start space-x-3">
                    <div className={cn(
                      "w-3 h-3 rounded-full mt-1.5 flex-shrink-0 transition-all duration-200",
                      getActivityColor(activity.activityType)
                    )}>
                      <div className="w-full h-full rounded-full animate-pulse opacity-70" />
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Activity Description */}
                      <p className="text-sm font-medium text-foreground leading-snug">
                        {activity.description}
                      </p>

                      {/* Activity Metadata */}
                      <div className="flex items-center space-x-4 mt-2">
                        <p className="text-xs text-muted-foreground">
                          {formatTimeAgo(activity.timestamp)}
                        </p>

                        <Badge variant="outline" className="text-xs px-2 py-0">
                          {activity.activityType.replace('_', ' ')}
                        </Badge>

                        {activity.biomeId && (
                          <Badge variant="secondary" className="text-xs px-2 py-0">
                            {activity.biomeId}
                          </Badge>
                        )}
                      </div>

                      {/* Biochemical Impact Visualization */}
                      {impactIntensity > 0.01 && (
                        <div className="mt-2 p-2 bg-background/50 rounded-md border">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-muted-foreground">Biochemical Impact</span>
                            <span className="text-xs font-mono text-foreground">
                              {dominantSignal.signal}: {dominantSignal.value > 0 ? '+' : ''}{dominantSignal.value.toFixed(3)}
                            </span>
                          </div>

                          {/* Impact Bar */}
                          <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
                            <div 
                              className={cn(
                                "h-full transition-all duration-500",
                                dominantSignal.value > 0 ? "bg-green-500" : "bg-red-500"
                              )}
                              style={{
                                width: `${Math.min(Math.abs(dominantSignal.value) * 100, 100)}%`
                              }}
                            />
                          </div>

                          {/* Signal Breakdown */}
                          <div className="grid grid-cols-4 gap-1 mt-2">
                            {Object.entries(activity.biochemicalImpact)
                              .filter(([, value]) => Math.abs(value) > 0.001)
                              .slice(0, 4)
                              .map(([signal, value]) => (
                                <div key={signal} className="text-center">
                                  <div className="text-xs text-muted-foreground capitalize">
                                    {signal.slice(0, 4)}
                                  </div>
                                  <div className={cn(
                                    "text-xs font-mono",
                                    value > 0 ? "text-green-600" : "text-red-600"
                                  )}>
                                    {value > 0 ? '+' : ''}{value.toFixed(2)}
                                  </div>
                                </div>
                              ))
                            }
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Hover Effect Indicator */}
                  <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}