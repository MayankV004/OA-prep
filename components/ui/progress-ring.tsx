import { cn } from '@/lib/utils';

interface ProgressRingProps {
  pct: number;
  size?: number;
  stroke?: number;
  completed?: boolean;
  label?: string;
  showPercentSymbol?: boolean;
  textClassName?: string;
}

export function ProgressRing({
  pct,
  size = 36,
  stroke = 2.5,
  completed = false,
  label,
  showPercentSymbol = false,
  textClassName,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, pct));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={label ?? `${clamped}% complete`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-emerald-500/15 dark:stroke-emerald-500/20"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="stroke-emerald-500 transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span
        className={cn(
          'absolute font-mono text-[9px] font-semibold tabular-nums',
          completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground',
          textClassName
        )}
      >
        {completed ? '✓' : showPercentSymbol ? `${clamped}%` : clamped}
      </span>
    </span>
  );
}
