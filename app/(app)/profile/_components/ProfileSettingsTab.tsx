'use client';

import { BellRing } from 'lucide-react';
import { ContestAlertPreferencesModal } from '@/components/contests/ContestAlertPreferencesModal';

export function ProfileSettingsTab() {
  const specs = [
    {
      index: '01',
      title: 'Multi-Platform',
      description: 'LeetCode, Codeforces, CodeChef, and AtCoder schedules synced in one feed.',
    },
    {
      index: '02',
      title: 'Flexible Timing',
      description: 'Choose automated reminders 24 hours, 2 hours, or 30 minutes before start.',
    },
    {
      index: '03',
      title: 'Calendar Ready',
      description: 'One-click Google Calendar links with local timezone offsets and divisions.',
    },
  ];

  return (
    <section className="border border-border rounded-lg bg-card overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
            Contest Radar &amp; Email Alerts
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Automated reminders before LeetCode, Codeforces, CodeChef, and AtCoder contests directly in your inbox.
          </p>
        </div>

        <ContestAlertPreferencesModal
          trigger={
            <button
              type="button"
              className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <BellRing className="size-3.5" />
              <span>Configure Radar</span>
            </button>
          }
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
        {specs.map((item) => (
          <div key={item.index} className="p-5 sm:p-6 space-y-2">
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold tracking-[0.14em]">
              {item.index}
            </span>
            <h4 className="font-display text-sm font-bold text-foreground">{item.title}</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
