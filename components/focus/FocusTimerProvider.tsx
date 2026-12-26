'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { focusApi, type FocusSessionDTO } from '@/lib/api/focus';
import { queryKeys } from '@/lib/query-keys';
import { playAmbientSound, playCompletionChime, stopAmbientSound } from '@/lib/focus/ambient';
import type { FocusCategory, FocusMode, FocusPreset } from '@/models/focusSession';
import type { AmbientSoundMode } from '@/models/focusSettings';

interface FocusTimerContextValue {
  activeSession: FocusSessionDTO | null;
  remainingSeconds: number;
  elapsedSeconds: number;
  isRunning: boolean;
  isPaused: boolean;
  ambientSound: AmbientSoundMode;
  strictTabShield: boolean;
  startSession: (input: {
    preset: FocusPreset;
    mode?: FocusMode;
    category: FocusCategory;
    targetLabel: string;
    plannedMinutes: number;
    blockStrictMode?: boolean;
  }) => Promise<void>;
  pauseSession: () => Promise<void>;
  resumeSession: () => Promise<void>;
  completeSession: () => Promise<void>;
  abandonSession: () => Promise<void>;
  setAmbientSound: (mode: AmbientSoundMode) => void;
  setStrictTabShield: (enabled: boolean) => void;
}

const FocusTimerContext = React.createContext<FocusTimerContextValue | null>(null);

export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusTimerProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  const [localSession, setLocalSession] = React.useState<FocusSessionDTO | null | undefined>(undefined);
  const [ambientOverride, setAmbientOverride] = React.useState<AmbientSoundMode | null>(null);
  const [shieldOverride, setShieldOverride] = React.useState<boolean | null>(null);
  const completingRef = React.useRef(false);
  const hiddenAtRef = React.useRef<number | null>(null);

  const { data: summary } = useQuery({
    queryKey: queryKeys.focus.summary(),
    queryFn: () => focusApi.getSummary(),
    staleTime: 60 * 1000,
    retry: false,
  });

  const activeSession =
    localSession !== undefined ? localSession : summary?.activeSession ?? null;
  const ambientSound = ambientOverride ?? summary?.settings.ambientSound ?? 'off';
  const strictTabShield = shieldOverride ?? summary?.settings.strictTabShield ?? false;

  const isRunning = activeSession?.status === 'active';
  const isPaused = activeSession?.status === 'paused';

  const plannedSeconds = (activeSession?.plannedMinutes ?? 0) * 60;
  const baseActiveSeconds = activeSession?.activeSeconds ?? 0;
  const liveDeltaSeconds =
    isRunning && activeSession?.lastHeartbeatAt
      ? Math.max(0, Math.floor((nowMs - new Date(activeSession.lastHeartbeatAt).getTime()) / 1000))
      : 0;
  const elapsedSeconds = Math.min(plannedSeconds, baseActiveSeconds + liveDeltaSeconds);
  const remainingSeconds = Math.max(0, plannedSeconds - elapsedSeconds);

  const syncSummary = React.useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.focus.summary() });
    queryClient.invalidateQueries({ queryKey: queryKeys.focus.milestones() });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }, [queryClient]);

  const completeSession = React.useCallback(async () => {
    if (!activeSession || completingRef.current) return;
    completingRef.current = true;
    try {
      await focusApi.updateSession(activeSession._id, { action: 'complete' });
      playCompletionChime();
      stopAmbientSound();
      setLocalSession(null);
      toast.success(
        activeSession.mode === 'break' ? 'Break finished' : 'Focus block completed',
        { description: `${activeSession.targetRef?.label || 'Session'} saved to your log.` }
      );
      syncSummary();
    } catch (err) {
      toast.error('Could not complete session', {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      completingRef.current = false;
    }
  }, [activeSession, syncSummary]);

  // 1-second local countdown tick
  React.useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  // Auto-complete when countdown reaches zero
  React.useEffect(() => {
    if (isRunning && activeSession && remainingSeconds <= 0 && !completingRef.current) {
      void completeSession();
    }
  }, [isRunning, activeSession, remainingSeconds, completeSession]);

  // Server heartbeat every 60 seconds while active
  React.useEffect(() => {
    if (!isRunning || !activeSession) return;
    const id = window.setInterval(() => {
      focusApi
        .updateSession(activeSession._id, { action: 'heartbeat' })
        .then((res) => {
          setLocalSession(res.session);
          setNowMs(Date.now());
        })
        .catch(() => {});
    }, 60 * 1000);
    return () => window.clearInterval(id);
  }, [isRunning, activeSession]);

  // Sync ambient audio only while a focus session is actively running
  React.useEffect(() => {
    if (isRunning && ambientSound !== 'off') {
      playAmbientSound(ambientSound);
    } else {
      stopAmbientSound();
    }
    return () => stopAmbientSound();
  }, [isRunning, ambientSound]);

  // Web Focus Shield: visibilitychange detection (warn + log distraction; auto-pause on strict or >5m hidden)
  React.useEffect(() => {
    if (!isRunning || !activeSession || activeSession.mode !== 'focus') return;

    const onVisibilityChange = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        focusApi
          .updateSession(activeSession._id, { action: 'distraction' })
          .then((res) => setLocalSession(res.session))
          .catch(() => {});

        if (strictTabShield || activeSession.blockStrictMode) {
          focusApi
            .updateSession(activeSession._id, { action: 'pause' })
            .then((res) => {
              setLocalSession(res.session);
              setNowMs(Date.now());
            })
            .catch(() => {});
          toast.warning('Focus timer paused', {
            description: 'Tab exit detected while Strict Focus Shield is enabled.',
          });
        }
      } else if (hiddenAtRef.current) {
        const awayMs = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (awayMs > 5 * 60 * 1000 && activeSession.status === 'active') {
          focusApi
            .updateSession(activeSession._id, { action: 'pause' })
            .then((res) => {
              setLocalSession(res.session);
              setNowMs(Date.now());
            })
            .catch(() => {});
          toast.info('Session auto-paused', {
            description: 'You were away for over 5 minutes.',
          });
        } else if (awayMs > 3000) {
          toast.warning('Distraction logged', {
            description: `Returned to ${activeSession.targetRef?.label || 'Focus Session'}.`,
          });
        }
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [isRunning, activeSession, strictTabShield]);

  const startSession = React.useCallback(
    async (input: {
      preset: FocusPreset;
      mode?: FocusMode;
      category: FocusCategory;
      targetLabel: string;
      plannedMinutes: number;
      blockStrictMode?: boolean;
    }) => {
      const res = await focusApi.startSession({
        ...input,
        blockStrictMode: input.blockStrictMode ?? strictTabShield,
      });
      setLocalSession(res.session);
      setNowMs(Date.now());
      syncSummary();
    },
    [strictTabShield, syncSummary]
  );

  const pauseSession = React.useCallback(async () => {
    if (!activeSession) return;
    const res = await focusApi.updateSession(activeSession._id, { action: 'pause' });
    setLocalSession(res.session);
    setNowMs(Date.now());
    syncSummary();
  }, [activeSession, syncSummary]);

  const resumeSession = React.useCallback(async () => {
    if (!activeSession) return;
    const res = await focusApi.updateSession(activeSession._id, { action: 'resume' });
    setLocalSession(res.session);
    setNowMs(Date.now());
  }, [activeSession]);

  const abandonSession = React.useCallback(async () => {
    if (!activeSession) return;
    await focusApi.updateSession(activeSession._id, { action: 'abandon' });
    stopAmbientSound();
    setLocalSession(null);
    toast.info('Session ended early');
    syncSummary();
  }, [activeSession, syncSummary]);

  const setAmbientSound = React.useCallback((mode: AmbientSoundMode) => {
    setAmbientOverride(mode);
    void focusApi.saveSettings({ ambientSound: mode }).catch(() => {});
  }, []);

  const setStrictTabShield = React.useCallback((enabled: boolean) => {
    setShieldOverride(enabled);
    void focusApi.saveSettings({ strictTabShield: enabled }).catch(() => {});
  }, []);

  const value = React.useMemo<FocusTimerContextValue>(
    () => ({
      activeSession,
      remainingSeconds,
      elapsedSeconds,
      isRunning,
      isPaused,
      ambientSound,
      strictTabShield,
      startSession,
      pauseSession,
      resumeSession,
      completeSession,
      abandonSession,
      setAmbientSound,
      setStrictTabShield,
    }),
    [
      activeSession,
      remainingSeconds,
      elapsedSeconds,
      isRunning,
      isPaused,
      ambientSound,
      strictTabShield,
      startSession,
      pauseSession,
      resumeSession,
      completeSession,
      abandonSession,
      setAmbientSound,
      setStrictTabShield,
    ]
  );

  return <FocusTimerContext.Provider value={value}>{children}</FocusTimerContext.Provider>;
}

export function useFocusTimer() {
  const ctx = React.useContext(FocusTimerContext);
  if (!ctx) throw new Error('useFocusTimer must be used within FocusTimerProvider');
  return ctx;
}
