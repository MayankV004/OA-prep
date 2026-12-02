'use client';

import { BellRing } from 'lucide-react';
import { ContestAlertPreferencesModal } from '@/components/contests/ContestAlertPreferencesModal';
import { Button } from '@/components/ui/button';

export function ProfileSettingsTab() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] sm:rounded-3xl bg-card dark:bg-card/50 shadow-e1 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div className="flex items-center gap-3">
            <span className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <BellRing className="size-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Contest Radar & Email Alerts
              </h3>
              <p className="text-xs text-muted-foreground">
                Automated reminders before LeetCode, Codeforces, CodeChef, and AtCoder contests.
              </p>
            </div>
          </div>

          <ContestAlertPreferencesModal
            trigger={
              <Button
                size="sm"
                className="rounded-full gap-1.5 text-xs font-semibold bg-primary hover:bg-primary-hover text-primary-foreground shadow-xs cursor-pointer"
              >
                <BellRing className="size-3.5" />
                <span>Configure Radar</span>
              </Button>
            }
          />
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          Receive precision automated reminders (24 hours, 2 hours, or 30 minutes before contest launch) directly in your inbox with 1-click Google Calendar sync links, local timezone offsets, and division filters.
        </p>

        <div className="grid gap-3 sm:grid-cols-3 pt-2">
          <div className="p-3.5 rounded-2xl bg-surface-sunken/60 dark:bg-white/[0.03]">
            <span className="text-xs font-bold text-foreground block">Multi-Platform</span>
            <span className="text-2xs text-muted-foreground">LeetCode, CF, CodeChef, AtCoder</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-surface-sunken/60 dark:bg-white/[0.03]">
            <span className="text-xs font-bold text-foreground block">Flexible Timing</span>
            <span className="text-2xs text-muted-foreground">24h, 2h, and 30m countdowns</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-surface-sunken/60 dark:bg-white/[0.03]">
            <span className="text-xs font-bold text-foreground block">Calendar Ready</span>
            <span className="text-2xs text-muted-foreground">Instant Google Calendar additions</span>
          </div>
        </div>
      </div>
    </div>
  );
}
