'use client';

import { isValidElement, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Bell, Check, Globe, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { cpApi } from '@/lib/api/cp';
import { cpQueries } from '@/lib/queries/cp';
import { queryKeys } from '@/lib/query-keys';

interface SubscriptionData {
  enabled: boolean;
  platforms: string[];
  leadTimes: string[];
  weeklyDigest: boolean;
  timezone: string;
  email: string;
  isAdmin?: boolean;
}

const ALL_PLATFORMS = [
  { id: 'leetcode', label: 'LeetCode', desc: 'Weekly & Biweekly' },
  { id: 'codeforces', label: 'Codeforces', desc: 'Div 1, 2, 3, 4 & Global' },
  { id: 'codechef', label: 'CodeChef', desc: 'Starters & Cook-Offs' },
  { id: 'atcoder', label: 'AtCoder', desc: 'ABC & ARC Contests' },
  { id: 'hackerearth', label: 'HackerEarth', desc: 'Challenges & OAs' },
];

const LEAD_TIMES = [
  { id: '24h', label: '24 Hours Before', desc: 'Planning ahead' },
  { id: '2h', label: '2 Hours Before', desc: 'Warmup & setup' },
  { id: '30m', label: '30 Mins Before', desc: 'Final countdown' },
];

function PreferencesForm({
  initialData,
  onClose,
}: {
  initialData: SubscriptionData;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(initialData.enabled);
  const [platforms, setPlatforms] = useState<string[]>(initialData.platforms || []);
  const [leadTimes, setLeadTimes] = useState<string[]>(initialData.leadTimes || []);
  const [weeklyDigest, setWeeklyDigest] = useState(initialData.weeklyDigest ?? true);
  const [timezone, setTimezone] = useState(
    initialData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'
  );

  const [testSent, setTestSent] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<SubscriptionData>) => cpApi.saveContestSubscription(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cp.subscription() });
      toast.success(
        enabled
          ? `Contest alerts updated! Reminders will be sent to ${initialData.email}.`
          : 'Contest alerts paused.'
      );
      onClose();
    },
    onError: (err: Error) => {
      toast.error(err?.message || 'Failed to save alert preferences');
    },
  });

  const testMutation = useMutation({
    mutationFn: () =>
      cpApi.saveContestSubscription<{ message?: string }>({ action: 'test', timezone }),
    onSuccess: (data) => {
      setTestSent(true);
      setTestError(null);
      toast.success(data?.message || `Test alert sent to ${initialData.email}!`);
      setTimeout(() => setTestSent(false), 8000);
    },
    onError: (err: Error) => {
      setTestError(err.message);
      toast.error(err.message);
      setTimeout(() => setTestError(null), 8000);
    },
  });

  const togglePlatform = (id: string) => {
    setPlatforms((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const toggleLeadTime = (id: string) => {
    setLeadTimes((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  const handleSave = () => {
    saveMutation.mutate({
      enabled,
      platforms,
      leadTimes,
      weeklyDigest,
      timezone,
    });
  };

  return (
    <div className="divide-y divide-border">
      {/* Master Status Row */}
      <div className="px-6 py-4 flex items-center justify-between gap-4 bg-surface-sunken/25">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-foreground">Contest Email Alerts</span>
            <span
              className={cn(
                'text-[10px] font-mono uppercase tracking-[0.14em] font-semibold',
                enabled
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-muted-foreground'
              )}
            >
              {enabled ? 'Active' : 'Paused'}
            </span>
          </div>
          <p className="text-xs font-mono text-muted-foreground truncate">
            {initialData.email}
          </p>
        </div>
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </div>

      {/* Main Two-Column Hairline Ledger */}
      <div
        className={cn(
          'grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-border transition-opacity',
          !enabled && 'opacity-45 pointer-events-none'
        )}
      >
        {/* Left: Platforms + Test Alert */}
        <div className="md:col-span-7 p-6 space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                01 · Platforms ({platforms.length} selected)
              </span>
              <button
                type="button"
                onClick={() =>
                  setPlatforms(
                    platforms.length === ALL_PLATFORMS.length
                      ? []
                      : ALL_PLATFORMS.map((p) => p.id)
                  )
                }
                className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {platforms.length === ALL_PLATFORMS.length ? 'Clear all' : 'Select all'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border border border-border rounded-lg overflow-hidden">
              {ALL_PLATFORMS.map((plat) => {
                const isSelected = platforms.includes(plat.id);
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => togglePlatform(plat.id)}
                    className={cn(
                      'p-3.5 text-left transition-colors cursor-pointer flex items-start justify-between gap-2',
                      isSelected
                        ? 'bg-emerald-500/[0.08] hover:bg-emerald-500/[0.12]'
                        : 'bg-card hover:bg-surface-sunken/40'
                    )}
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-foreground block">
                        {plat.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground block mt-0.5">
                        {plat.desc}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'size-4 rounded border mt-0.5 shrink-0 inline-flex items-center justify-center transition-colors',
                        isSelected
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-border bg-transparent'
                      )}
                    >
                      {isSelected && <Check className="size-2.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verify Email Delivery */}
          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <span className="text-xs font-semibold text-foreground block">
                Verify email delivery
              </span>
              <span className="text-[11px] text-muted-foreground block truncate">
                Send a sample alert to {initialData.email}.
              </span>
            </div>

            <button
              type="button"
              onClick={() => testMutation.mutate()}
              disabled={testMutation.isPending || !enabled}
              className="h-8 px-3.5 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-medium text-foreground inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              {testMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : testSent ? (
                <>
                  <Check className="size-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Sent</span>
                </>
              ) : (
                <>
                  <Send className="size-3 text-emerald-500" />
                  <span>Send Test Alert</span>
                </>
              )}
            </button>
          </div>

          {testError && (
            <p className="text-xs font-mono text-destructive">{testError}</p>
          )}
        </div>

        {/* Right: Lead Times, Digest, Timezone */}
        <div className="md:col-span-5 p-6 space-y-5">
          <div className="space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              02 · Lead Times
            </span>
            <div className="divide-y divide-border border border-border rounded-lg overflow-hidden">
              {LEAD_TIMES.map((lt) => {
                const isSelected = leadTimes.includes(lt.id);
                return (
                  <button
                    key={lt.id}
                    type="button"
                    onClick={() => toggleLeadTime(lt.id)}
                    className={cn(
                      'w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-emerald-500/[0.08] hover:bg-emerald-500/[0.12]'
                        : 'bg-card hover:bg-surface-sunken/40'
                    )}
                  >
                    <div>
                      <span className="text-xs font-semibold text-foreground block">
                        {lt.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground block">{lt.desc}</span>
                    </div>
                    <span
                      className={cn(
                        'size-4 rounded border shrink-0 inline-flex items-center justify-center transition-colors',
                        isSelected
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-border bg-transparent'
                      )}
                    >
                      {isSelected && <Check className="size-2.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-foreground block">
                Weekly Monday Digest
              </span>
              <span className="text-[11px] text-muted-foreground block">
                Full week&apos;s schedule in one email
              </span>
            </div>
            <Switch checked={weeklyDigest} onCheckedChange={setWeeklyDigest} />
          </div>

          <div className="pt-4 border-t border-border space-y-1.5">
            <label
              htmlFor="alert-timezone"
              className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground flex items-center gap-1.5"
            >
              <Globe className="size-3" />
              <span>Timezone</span>
            </label>
            <input
              id="alert-timezone"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="e.g. Asia/Kolkata"
              className="w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs font-mono text-foreground focus:outline-none focus:border-emerald-500/70 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-6 py-4 bg-surface-sunken/25 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saveMutation.isPending}
          className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Check className="size-3.5" />
              <span>Save Preferences</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function ContestAlertPreferencesModal({
  trigger,
  open,
  onOpenChange,
}: {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const setIsOpen = isControlled ? onOpenChange! : setInternalOpen;

  const { data, isLoading } = useQuery({
    ...cpQueries.subscription<{ subscription: SubscriptionData }>(),
    enabled: isOpen,
  });

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger ? (
        <DialogTrigger render={isValidElement(trigger) ? trigger : <span>{trigger}</span>} />
      ) : (
        <DialogTrigger
          render={
            <Button variant="outline" className="gap-2 font-medium h-9 rounded-md text-xs">
              <Bell className="size-3.5 text-emerald-500" />
              <span>Contest Alerts</span>
            </Button>
          }
        />
      )}

      <DialogContent className="w-full max-w-[calc(100%-2rem)] sm:max-w-xl md:max-w-3xl max-h-[90vh] overflow-y-auto p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-border space-y-1">
          <DialogTitle className="text-base sm:text-lg font-display font-bold tracking-tight">
            Contest Alert Preferences
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Configure platforms, reminder lead times, and weekly digest delivery.
          </DialogDescription>
        </DialogHeader>

        {isLoading || !data ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <Loader2 className="size-5 animate-spin text-emerald-500" />
            <span className="text-xs font-mono text-muted-foreground">
              Loading preferences...
            </span>
          </div>
        ) : (
          <PreferencesForm
            initialData={data.subscription}
            onClose={() => setIsOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
