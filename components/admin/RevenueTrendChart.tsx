'use client';

import { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

export interface RevenuePoint {
  date: string;
  revenue: number;
  cumulativeRevenue: number;
  revenueInr?: number;
  cumulativeRevenueInr?: number;
}

interface RevenueTrendChartProps {
  data: RevenuePoint[];
  totalRevenue: number;
  totalRevenueInr?: number;
  mrr: number;
  mrrInr?: number;
}

export function RevenueTrendChart({
  data = [],
  totalRevenue = 0,
  totalRevenueInr = 0,
  mrr = 0,
  mrrInr = 0,
}: RevenueTrendChartProps) {
  const [viewMode, setViewMode] = useState<'cumulative' | 'daily'>('cumulative');
  const [currency, setCurrency] = useState<'USD' | 'INR'>(
    totalRevenue === 0 && totalRevenueInr > 0 ? 'INR' : 'USD'
  );

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-xs text-muted-foreground font-mono">
        No subscription revenue recorded yet.
      </div>
    );
  }

  const symbol = currency === 'INR' ? '₹' : '$';
  const activeKey =
    currency === 'INR'
      ? viewMode === 'cumulative'
        ? 'cumulativeRevenueInr'
        : 'revenueInr'
      : viewMode === 'cumulative'
        ? 'cumulativeRevenue'
        : 'revenue';

  const displayTotal = currency === 'INR' ? totalRevenueInr : totalRevenue;
  const displayMrr = currency === 'INR' ? mrrInr : mrr;
  const firstPoint = data[0];
  const lastPoint = data[data.length - 1];
  const delta =
    currency === 'INR'
      ? (lastPoint?.cumulativeRevenueInr ?? 0) - (firstPoint?.cumulativeRevenueInr ?? 0)
      : (lastPoint?.cumulativeRevenue ?? 0) - (firstPoint?.cumulativeRevenue ?? 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-border">
        <div className="space-y-0.5">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
            {viewMode === 'cumulative' ? 'Cumulative Revenue' : '30-Day Delta'} ({currency})
          </span>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {symbol}
              {(viewMode === 'cumulative' ? displayTotal : delta).toLocaleString()}
            </span>
            <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {symbol}
              {displayMrr.toLocaleString()}/mo MRR
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-[11px] font-mono">
            {(['USD', 'INR'] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={cn(
                  'px-2.5 py-1 transition-colors cursor-pointer',
                  currency === cur
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {cur}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-[11px] font-mono">
            {(
              [
                { id: 'cumulative', label: 'Cumulative' },
                { id: 'daily', label: 'Daily' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={cn(
                  'px-2.5 py-1 transition-colors cursor-pointer',
                  viewMode === mode.id
                    ? 'bg-surface-sunken text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="h-[240px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="admin-revenue-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />

            <XAxis
              dataKey="date"
              tickFormatter={(d) => {
                try {
                  return format(parseISO(d), 'MMM d');
                } catch {
                  return d;
                }
              }}
              stroke="var(--muted-foreground)"
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              minTickGap={32}
            />

            <YAxis
              tickFormatter={(v) => `${symbol}${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
              stroke="var(--muted-foreground)"
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={48}
            />

            <Tooltip
              cursor={{ stroke: '#10b981', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as RevenuePoint;
                const cum = currency === 'INR' ? pt.cumulativeRevenueInr ?? 0 : pt.cumulativeRevenue;
                const day = currency === 'INR' ? pt.revenueInr ?? 0 : pt.revenue;
                return (
                  <div className="rounded-lg border border-border bg-card p-3 shadow-e3 text-xs font-mono space-y-1">
                    <div className="text-[10px] text-muted-foreground">
                      {(() => {
                        try {
                          return format(parseISO(label as string), 'MMM d, yyyy');
                        } catch {
                          return label;
                        }
                      })()}
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Cumulative</span>
                      <span className="font-bold text-foreground">
                        {symbol}
                        {cum.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Daily</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        +{symbol}
                        {day.toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              }}
            />

            <Area
              type="monotone"
              dataKey={activeKey}
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#admin-revenue-gradient)"
              activeDot={{
                r: 4,
                fill: '#10b981',
                stroke: 'var(--background)',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
