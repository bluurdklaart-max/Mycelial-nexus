import { cn } from '@/lib/utils';
import type { BiochemicalSignal } from '@shared/schema';

interface BiochemicalIndicatorProps {
  signal: BiochemicalSignal;
  value: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  animated?: boolean;
  showLabel?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function BiochemicalIndicator({ 
  signal, 
  value, 
  size = 'md',
  animated = false,
  showLabel = true,
  className,
  style
}: BiochemicalIndicatorProps) {
  const sizeClasses = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const getSignalColor = (signal: BiochemicalSignal) => {
    const colors = {
      joy: 'bg-biochemical-joy',
      trust: 'bg-biochemical-trust',
      stress: 'bg-biochemical-stress',
      inspiration: 'bg-biochemical-inspiration',
      curiosity: 'bg-biochemical-curiosity',
      wisdom: 'bg-biochemical-wisdom',
      safety: 'bg-biochemical-safety',
      reciprocity: 'bg-biochemical-reciprocity'
    };
    return colors[signal];
  };

  const getIntensityOpacity = (value: number) => {
    if (value > 0.8) return 'opacity-100';
    if (value > 0.6) return 'opacity-80';
    if (value > 0.4) return 'opacity-60';
    if (value > 0.2) return 'opacity-40';
    return 'opacity-20';
  };

  const signalColor = getSignalColor(signal);
  const intensity = getIntensityOpacity(value);

  return (
    <div 
      className={cn(
        'biochemical-indicator flex items-center space-x-1',
        className
      )}
      title={`${signal}: ${Math.round(value * 100)}%`}
      style={style}
    >
      <div 
        className={cn(
          'rounded-full transition-all duration-300',
          sizeClasses[size],
          signalColor,
          intensity,
          animated && 'animate-biochemical-flow'
        )}
      />
      {showLabel && (
        <span className="text-xs text-muted-foreground capitalize">
          {signal}
        </span>
      )}
    </div>
  );
}
