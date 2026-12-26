import { apiFetch } from './client';
import type { FocusCategory, FocusMode, FocusPreset, FocusStatus } from '@/models/focusSession';
import type { MilestoneKind } from '@/models/focusMilestone';
import type { AmbientSoundMode, LeaderboardDisplayMode } from '@/models/focusSettings';

export interface FocusSessionDTO {
  _id: string;
  preset: FocusPreset;
  mode: FocusMode;
  category: FocusCategory;
  targetRef: { type?: string; id?: string; label: string };
  plannedMinutes: number;
  activeSeconds: number;
  distractionCount: number;
  pairedActionsCount: number;
  status: FocusStatus;
  blockStrictMode: boolean;
  startedAt: string;
  lastHeartbeatAt: string;
  endedAt?: string;
}

export interface FocusSettingsDTO {
  dailyGoalMinutes: number;
  defaultPreset: FocusPreset;
  strictTabShield: boolean;
  ambientSound: AmbientSoundMode;
  leaderboardOptIn: boolean;
  leaderboardDisplay: LeaderboardDisplayMode;
  focusHandle: string;
  blockedDomains: string[];
  hasExtensionToken: boolean;
}

export interface FocusSummaryDTO {
  todayMinutes: number;
  dailyGoalMinutes: number;
  streak: number;
  completedToday: number;
  weeklySeries: Array<{
    date: string;
    label: string;
    dsa: number;
    review: number;
    cs_core: number;
    oa: number;
    general: number;
    total: number;
  }>;
  activeSession: FocusSessionDTO | null;
  recentSessions: FocusSessionDTO[];
  settings: FocusSettingsDTO;
}

export interface FocusMilestoneDTO {
  _id: string;
  title: string;
  kind: MilestoneKind;
  targetValue: number;
  currentValue: number;
  autoVerified: boolean;
  filterCategory?: string;
  deadline?: string;
  completedAt?: string;
  createdAt: string;
}

export interface LeaderboardEntryDTO {
  rank: number;
  displayName: string;
  college: string;
  focusMinutes: number;
  scoredMinutes: number;
  outputBonus: number;
  distractionPenalty: number;
  totalScore: number;
  sessionsCompleted: number;
  isYou: boolean;
}

export interface LeaderboardDTO {
  scope: 'global' | 'college';
  week: 'current' | 'previous';
  weekKey: string;
  userCollege: string;
  optedIn: boolean;
  entries: LeaderboardEntryDTO[];
  myEntry: LeaderboardEntryDTO | null;
}

export const focusApi = {
  getSummary: () => apiFetch<FocusSummaryDTO>('/api/focus/summary', { redirectOn401: false }),
  startSession: (payload: {
    preset: FocusPreset;
    mode?: FocusMode;
    category: FocusCategory;
    targetLabel: string;
    targetType?: string;
    targetId?: string;
    plannedMinutes: number;
    blockStrictMode?: boolean;
  }) => apiFetch<{ session: FocusSessionDTO }>('/api/focus/sessions', { method: 'POST', json: payload }),
  updateSession: (
    id: string,
    payload: {
      action: 'heartbeat' | 'pause' | 'resume' | 'distraction' | 'complete' | 'abandon' | 'paired_action';
    }
  ) =>
    apiFetch<{ session: FocusSessionDTO }>(
      `/api/focus/sessions/${encodeURIComponent(id)}`,
      { method: 'PATCH', json: payload }
    ),
  getSettings: () => apiFetch<{ settings: FocusSettingsDTO }>('/api/focus/settings'),
  saveSettings: (payload: Partial<Omit<FocusSettingsDTO, 'hasExtensionToken'>>) =>
    apiFetch<{ settings: FocusSettingsDTO }>('/api/focus/settings', {
      method: 'PATCH',
      json: payload,
    }),
  listMilestones: () => apiFetch<{ milestones: FocusMilestoneDTO[] }>('/api/focus/milestones'),
  createMilestone: (payload: {
    title: string;
    kind: MilestoneKind;
    targetValue: number;
    autoVerified?: boolean;
    filterCategory?: string;
    deadline?: string | null;
  }) =>
    apiFetch<{ milestone: FocusMilestoneDTO }>('/api/focus/milestones', {
      method: 'POST',
      json: payload,
    }),
  updateMilestone: (
    id: string,
    payload: { title?: string; targetValue?: number; currentValue?: number; deadline?: string | null }
  ) =>
    apiFetch<{ milestone: FocusMilestoneDTO }>(`/api/focus/milestones/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      json: payload,
    }),
  deleteMilestone: (id: string) =>
    apiFetch<{ success: boolean }>(`/api/focus/milestones/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  getLeaderboard: (scope: 'global' | 'college' = 'global', week: 'current' | 'previous' = 'current') =>
    apiFetch<LeaderboardDTO>(`/api/focus/leaderboard?scope=${scope}&week=${week}`),
  createExtensionToken: () =>
    apiFetch<{ token: string }>('/api/focus/extension/token', { method: 'POST' }),
  revokeExtensionToken: () =>
    apiFetch<{ success: boolean }>('/api/focus/extension/token', { method: 'DELETE' }),
};
