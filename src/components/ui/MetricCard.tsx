import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  trend?: { value: string; direction: 'up' | 'down' | 'neutral'; positive?: boolean };
  icon?: string;
  iconVariant?: 'outline' | 'solid';
  variant?: 'default' | 'critical' | 'warning' | 'positive' | 'hero';
  className?: string;
}

const topAccentStyles = {
  default: 'border-t-2 border-t-border',
  critical: 'border-t-2 border-t-scarlet',
  warning: 'border-t-2 border-t-amber-600',
  positive: 'border-t-2 border-t-navy',
  hero: 'border-t-2 border-t-navy',
};

export default function MetricCard({
  label,
  value,
  subtext,
  trend,
  variant = 'default',
  className = '',
}: MetricCardProps) {
  return (
    <div
      className={`rounded-md border border-border bg-card p-5 flex flex-col gap-2 ${topAccentStyles[variant]} ${className}`}
    >
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="flex items-baseline justify-between gap-2">
        <p
          className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-tabular ${
            variant === 'critical' ? 'text-scarlet' : 'text-foreground'
          }`}
        >
          {value}
        </p>
        {trend && (
          <span
            className={`text-[11px] font-semibold ${
              trend.direction === 'neutral'
                ? 'text-muted-foreground'
                : trend.positive
                ? 'text-navy dark:text-white/80'
                : 'text-scarlet'
            }`}
          >
            {trend.value}
          </span>
        )}
      </div>
      {subtext && <p className="text-xs text-muted-foreground">{subtext}</p>}
    </div>
  );
}
