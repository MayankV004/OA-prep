'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

interface ChartPoint {
  date: string;
  codeforces?: number;
  leetcode?: number;
  atcoder?: number;
  codechef?: number;
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  color: 'var(--foreground)',
  border: '1px solid var(--border)',
  borderRadius: '10px',
  boxShadow: 'none',
  fontSize: '12px',
  padding: '8px 12px',
} as const;

export function RatingProgressChart({ data }: { data: ChartPoint[] }) {
  if (!data || data.length === 0) {
    return (
      <section className="space-y-4">
        <div className="pb-3 border-b border-border space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">Rating trajectory</h2>
          <p className="text-xs text-muted-foreground">
            Historical ratings plotted across Codeforces, LeetCode, CodeChef, and AtCoder.
          </p>
        </div>
        <div className="py-12 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">No rating history yet</p>
            <p className="text-xs text-muted-foreground">
              Link a competitive programming handle in your profile to plot your contest progression.
            </p>
          </div>
          <Link
            href="/profile"
            className="group inline-flex items-center gap-1 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline w-fit shrink-0"
          >
            <span>Open profile</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </section>
    );
  }

  const allRatings: number[] = [];
  data.forEach((p) => {
    if (typeof p.codeforces === 'number' && p.codeforces > 0) allRatings.push(p.codeforces);
    if (typeof p.leetcode === 'number' && p.leetcode > 0) allRatings.push(p.leetcode);
    if (typeof p.atcoder === 'number' && p.atcoder > 0) allRatings.push(p.atcoder);
    if (typeof p.codechef === 'number' && p.codechef > 0) allRatings.push(p.codechef);
  });

  const minRating = allRatings.length > 0 ? Math.min(...allRatings) : 1000;
  const maxRating = allRatings.length > 0 ? Math.max(...allRatings) : 2000;

  const yMin = Math.max(0, Math.floor((minRating - 50) / 100) * 100);
  const yMax = Math.ceil((maxRating + 50) / 100) * 100;

  const yTicks: number[] = [];
  for (let val = yMin; val <= yMax; val += 100) {
    yTicks.push(val);
  }

  return (
    <section className="space-y-5 pb-8 border-b border-border">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-border">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">Rating trajectory</h2>
          <p className="text-xs text-muted-foreground">
            Chronological ratings across connected platforms.
          </p>
        </div>
        <span className="text-xs font-mono text-muted-foreground tabular-nums">
          {data.length} rated events
        </span>
      </div>

      <div className="h-[340px] sm:h-[380px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" strokeOpacity={0.5} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(d) => {
                try {
                  return format(parseISO(d), 'MMM yy');
                } catch {
                  return d;
                }
              }}
              stroke="var(--muted-foreground)"
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={false}
              minTickGap={32}
            />
            <YAxis
              allowDecimals={false}
              stroke="var(--muted-foreground)"
              tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={false}
              domain={[yMin, yMax]}
              ticks={yTicks}
              width={48}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(d) => {
                try {
                  return format(parseISO(d as string), 'MMM d, yyyy');
                } catch {
                  return d;
                }
              }}
            />
            <Legend
              verticalAlign="top"
              align="right"
              wrapperStyle={{ fontSize: '11px', fontFamily: 'var(--font-mono)', paddingBottom: '12px' }}
            />
            <Line
              type="monotone"
              dataKey="codeforces"
              name="Codeforces"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#3b82f6' }}
              activeDot={{ r: 4.5, stroke: 'var(--background)', strokeWidth: 2 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="leetcode"
              name="LeetCode"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#f59e0b' }}
              activeDot={{ r: 4.5, stroke: 'var(--background)', strokeWidth: 2 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="codechef"
              name="CodeChef"
              stroke="#f97316"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#f97316' }}
              activeDot={{ r: 4.5, stroke: 'var(--background)', strokeWidth: 2 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="atcoder"
              name="AtCoder"
              stroke="#06b6d4"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#06b6d4' }}
              activeDot={{ r: 4.5, stroke: 'var(--background)', strokeWidth: 2 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
