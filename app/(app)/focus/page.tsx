'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Shield,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { focusApi } from '@/lib/api/focus';
import { queryKeys } from '@/lib/query-keys';
import { formatCountdown, useFocusTimer } from '@/components/focus/FocusTimerProvider';
import { FocusMilestonesPanel } from '@/components/focus/FocusMilestonesPanel';
import { FocusLeaderboardPanel } from '@/components/focus/FocusLeaderboardPanel';
import { FocusSettingsDialog } from '@/components/focus/FocusSettingsDialog';
import { ProgressRing } from '@/components/ui/progress-ring';
import { Skeleton } from '@/components/ui/skeleton';
import { fieldClassName } from '@/components/ui/form-styles';
import { relativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { FocusCategory, FocusPreset } from '@/models/focusSession';
import type { AmbientSoundMode } from '@/models/focusSettings';

const PRESETS: Array<{ id: FocusPreset; label: string; minutes: number }> = [
  { id: 'pomodoro', label: 'Pomodoro', minutes: 25 },
  { id: 'deep_work', label: 'Deep Work', minutes: 50 },
  { id: 'oa_sprint', label: 'OA Sprint', minutes: 90 },
  { id: 'custom', label: 'Custom', minutes: 40 },
];

const CATEGORIES: Array<{ id: FocusCategory; label: string }> = [
  { id: 'dsa', label: 'Pattern DSA' },
  { id: 'review', label: 'Daily Review' },
  { id: 'cs_core', label: 'CS Core' },
  { id: 'oa', label: 'Mock OA' },
  { id: 'general', label: 'General' },
];

const DAILY_GOALS = [60, 120, 240, 360];

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function FocusPage() {
  const queryClient = useQueryClient();
  const timer = useFocusTimer();

  const [tab, setTab] = useState<'workspace' | 'milestones' | 'leaderboard'>('workspace');
  const [preset, setPreset] = useState<FocusPreset>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState(40);
  const [category, setCategory] = useState<FocusCategory>('dsa');
  const [targetLabel, setTargetLabel] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const { data: summary, isLoading } = useQuery({
    queryKey: queryKeys.focus.summary(),
    queryFn: () => focusApi.getSummary(),
  });

  const updateGoal = useMutation({
    mutationFn: (dailyGoalMinutes: number) => focusApi.saveSettings({ dailyGoalMinutes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.focus.summary() });
      queryClient.invalidateQueries({ queryKey: queryKeys.focus.settings() });
    },
  });

  const plannedMinutes =
    preset === 'custom'
      ? Math.max(1, Math.min(240, customMinutes || 25))
      : PRESETS.find((p) => p.id === preset)?.minutes ?? 25;

  const todayMinutes = summary?.todayMinutes ?? 0;
  const dailyGoalMinutes = summary?.dailyGoalMinutes ?? 120;
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoalMinutes)) * 100));

  const activeCountdown = timer.activeSession
    ? formatCountdown(timer.remainingSeconds)
    : formatCountdown(plannedMinutes * 60);

  const stageProgress = timer.activeSession
    ? Math.min(
        100,
        Math.round((timer.elapsedSeconds / Math.max(1, timer.activeSession.plannedMinutes * 60)) * 100)
      )
    : 0;

  return (
    <div
      className={cn(
        'w-full max-w-6xl mx-auto pb-20 space-y-8',
        fullscreen && 'fixed inset-0 z-50 max-w-none bg-background p-6 sm:p-12 overflow-y-auto flex flex-col justify-center'
      )}
    >
      {!fullscreen && (
        <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-foreground">
              Focus Mode
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
              Context-aware Pomodoro and deep-work sessions tied directly to your DSA, review, and OA prep—with daily goals, milestones, and site blocking.
            </p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <ProgressRing pct={goalPct} size={44} stroke={3} completed={goalPct >= 100} />
            <div className="font-mono space-y-0.5">
              <span className="block text-[10px] text-muted-foreground">Today</span>
              <span className="text-sm font-bold text-foreground tabular-nums">
                {formatDuration(todayMinutes)} / {formatDuration(dailyGoalMinutes)}
              </span>
            </div>
            <div className="font-mono space-y-0.5 pl-4 border-l border-border">
              <span className="block text-[10px] text-muted-foreground">Streak</span>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 tabular-nums">
                <Flame className="size-3.5" /> {summary?.streak ?? 0}d
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Focus Shield & Chrome Extension"
              className="h-9 px-3 rounded-md border border-border hover:border-emerald-500/40 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Shield className="size-3.5 text-emerald-500" />
              <span className="hidden sm:inline">Shield</span>
            </button>
          </div>
        </header>
      )}

      {!fullscreen && (
        <div className="flex items-center gap-6 border-b border-border/70">
          {([
            { id: 'workspace', label: 'Workspace' },
            { id: 'milestones', label: 'Milestones' },
            { id: 'leaderboard', label: 'Leaderboard' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'relative py-3 text-sm font-medium transition-colors cursor-pointer outline-none',
                tab === item.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
              {tab === item.id && (
                <span className="absolute bottom-0 inset-x-0 h-[2px] bg-emerald-500" />
              )}
            </button>
          ))}
        </div>
      )}

      {(tab === 'workspace' || fullscreen) && (
        <div className="space-y-10">
          {/* ── Timer Stage ──────────────────────────────────────────── */}
          <section className={cn('border border-border rounded-lg bg-card p-6 sm:p-10 space-y-8', fullscreen && 'max-w-3xl w-full mx-auto')}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-border p-1 font-mono text-[11px]">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={Boolean(timer.activeSession)}
                    onClick={() => setPreset(p.id)}
                    className={cn(
                      'px-3 py-1.5 rounded transition-colors cursor-pointer disabled:opacity-50',
                      preset === p.id
                        ? 'bg-emerald-500 text-black font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {p.label} {p.id !== 'custom' ? `· ${p.minutes}m` : ''}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const order: AmbientSoundMode[] = ['off', 'brown', 'rain'];
                    const next = order[(order.indexOf(timer.ambientSound) + 1) % order.length];
                    timer.setAmbientSound(next);
                  }}
                  title={`Ambient sound: ${timer.ambientSound}`}
                  className="h-8 px-2.5 rounded-md border border-border text-[11px] font-mono text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 cursor-pointer capitalize"
                >
                  {timer.ambientSound === 'off' ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5 text-emerald-500" />}
                  <span>{timer.ambientSound}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreen((v) => !v)}
                  aria-label={fullscreen ? 'Exit full screen' : 'Enter distraction-free full screen'}
                  className="size-8 rounded-md border border-border inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                </button>
              </div>
            </div>

            <div className="text-center space-y-4">
              {timer.activeSession ? (
                <p className="text-xs font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {timer.activeSession.targetRef?.label || 'Focus Session'}
                  {timer.activeSession.distractionCount > 0
                    ? ` · ${timer.activeSession.distractionCount} tab exit${timer.activeSession.distractionCount === 1 ? '' : 's'}`
                    : ''}
                </p>
              ) : (
                <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Ready to lock in
                </p>
              )}

              <div className="font-display text-6xl sm:text-8xl font-bold tracking-[-0.05em] text-foreground tabular-nums leading-none">
                {activeCountdown}
              </div>

              <div className="h-[3px] max-w-md mx-auto rounded-full bg-border overflow-hidden">
                <div
                  style={{ width: `${stageProgress}%` }}
                  className="h-full bg-emerald-500 transition-all duration-500"
                />
              </div>
            </div>

            {!timer.activeSession ? (
              <div className="max-w-xl mx-auto space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FocusCategory)}
                    aria-label="Study category"
                    className={cn(fieldClassName, 'sm:col-span-4 cursor-pointer')}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={targetLabel}
                    onChange={(e) => setTargetLabel(e.target.value)}
                    placeholder="What are you working on? (e.g. Sliding Window)"
                    className={cn(fieldClassName, 'sm:col-span-8')}
                  />
                </div>

                {preset === 'custom' && (
                  <div className="flex items-center justify-center gap-2 text-xs font-mono text-muted-foreground">
                    <span>Duration (minutes):</span>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(Number(e.target.value))}
                      className={cn(fieldClassName, 'w-20 text-center font-mono tabular-nums')}
                    />
                  </div>
                )}

                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      void timer.startSession({
                        preset,
                        mode: 'focus',
                        category,
                        targetLabel: targetLabel.trim() || `${CATEGORIES.find((c) => c.id === category)?.label} Session`,
                        plannedMinutes,
                      })
                    }
                    className="h-11 px-8 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play className="size-4" />
                    <span>Start Focus ({plannedMinutes}m)</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {timer.isRunning ? (
                  <button
                    type="button"
                    onClick={() => void timer.pauseSession()}
                    className="h-10 px-6 rounded-full bg-amber-500 hover:bg-amber-400 text-black text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Pause className="size-4" />
                    <span>Pause</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void timer.resumeSession()}
                    className="h-10 px-6 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="size-4" />
                    <span>Resume</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void timer.completeSession()}
                  className="h-10 px-5 rounded-full border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="size-4" />
                  <span>Complete &amp; Log</span>
                </button>

                <button
                  type="button"
                  onClick={() => void timer.abandonSession()}
                  className="h-10 px-4 rounded-full border border-border text-muted-foreground hover:text-rose-500 hover:border-rose-500/40 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="size-3.5" />
                  <span>End</span>
                </button>
              </div>
            )}
          </section>

          {!fullscreen && (
            <>
              {/* ── Daily Goal & 7-Day Chart ─────────────────────────── */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-border">
                <div className="lg:col-span-4 space-y-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Daily Target
                    </span>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                      {formatDuration(dailyGoalMinutes)} / day
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2 font-mono text-xs">
                    {DAILY_GOALS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => updateGoal.mutate(g)}
                        className={cn(
                          'h-8 px-3 rounded-md border transition-colors cursor-pointer',
                          dailyGoalMinutes === g
                            ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold'
                            : 'border-border text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {g / 60}h
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Only active focus blocks count. Tabs left idle over 5 minutes auto-pause.
                  </p>
                </div>

                <div className="lg:col-span-8 space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                    <span>Last 7 days (minutes)</span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-emerald-500" /> DSA</span>
                      <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-emerald-300 dark:bg-emerald-700" /> Review</span>
                      <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-amber-500" /> OA</span>
                      <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-zinc-400" /> CS/Other</span>
                    </div>
                  </div>

                  {isLoading ? (
                    <Skeleton className="h-44 w-full rounded-lg" />
                  ) : (
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={summary?.weeklySeries ?? []}>
                          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} vertical={false} />
                          <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={32} />
                          <Tooltip />
                          <Bar dataKey="dsa" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                          <Bar dataKey="review" stackId="a" fill="#6ee7b7" />
                          <Bar dataKey="oa" stackId="a" fill="#f59e0b" />
                          <Bar dataKey="cs_core" stackId="a" fill="#a1a1aa" />
                          <Bar dataKey="general" stackId="a" fill="#71717a" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </section>

              {/* ── Recent Sessions ──────────────────────────────────── */}
              <section className="space-y-3">
                <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Recent Sessions
                </h2>
                {(summary?.recentSessions.length ?? 0) === 0 ? (
                  <div className="py-10 text-center border border-border rounded-lg bg-card/40 text-xs text-muted-foreground">
                    No focus sessions logged yet. Start your first block above.
                  </div>
                ) : (
                  <div className="border border-border rounded-lg divide-y divide-border/70 bg-card overflow-hidden">
                    {summary!.recentSessions.map((s) => (
                      <div
                        key={s._id}
                        className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-foreground truncate">
                            {s.targetRef?.label || 'Focus Session'}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {CATEGORIES.find((c) => c.id === s.category)?.label || s.category} · {relativeTime(s.startedAt)}
                          </p>
                        </div>

                        <div className="flex items-center gap-4 font-mono tabular-nums shrink-0">
                          {s.distractionCount > 0 && (
                            <span className="text-amber-600 dark:text-amber-400">
                              {s.distractionCount} exit{s.distractionCount === 1 ? '' : 's'}
                            </span>
                          )}
                          <span className="text-foreground font-semibold">
                            {Math.max(0, Math.round(s.activeSeconds / 60))}m
                          </span>
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded border text-[10px] uppercase',
                              s.status === 'completed'
                                ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                                : 'border-border text-muted-foreground'
                            )}
                          >
                            {s.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {!fullscreen && tab === 'milestones' && <FocusMilestonesPanel />}
      {!fullscreen && tab === 'leaderboard' && <FocusLeaderboardPanel />}

      <FocusSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
