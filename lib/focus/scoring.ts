/** Maximum scored focus minutes per calendar day (8 hours) to prevent farming / unhealthy grinding. */
export const MAX_DAILY_SCORED_MINUTES = 480;
/** Maximum heartbeat delta credited in a single ping (2 minutes). */
export const MAX_HEARTBEAT_DELTA_SECONDS = 120;
/** Minimum daily focused minutes to count toward a streak when no higher threshold is met. */
export const MIN_STREAK_DAY_MINUTES = 25;
/** Maximum paired output bonus points per session. */
export const MAX_PAIRED_BONUS_PER_SESSION = 25;

/**
 * Clamp heartbeat delta to wall-clock elapsed time since lastHeartbeatAt.
 * Prevents clients from inflating activeSeconds beyond real elapsed time or sleeping tabs.
 */
export function clampHeartbeatDelta(
  lastHeartbeatAt: Date,
  now: Date,
  maxDeltaSeconds: number = MAX_HEARTBEAT_DELTA_SECONDS
): number {
  const wallDeltaSec = Math.floor((now.getTime() - lastHeartbeatAt.getTime()) / 1000);
  if (!Number.isFinite(wallDeltaSec) || wallDeltaSec <= 0) return 0;
  return Math.min(wallDeltaSec, maxDeltaSeconds);
}

export interface ScoredSessionInput {
  startedAt: Date;
  activeSeconds: number;
  pairedActionsCount?: number;
  distractionCount?: number;
}

export interface WeightedScoreResult {
  rawMinutes: number;
  scoredMinutes: number;
  outputBonus: number;
  distractionPenalty: number;
  totalScore: number;
}

/**
 * Compute anti-gaming weekly/period Focus Score with daily 8h cap and capped paired output bonus.
 */
export function computeWeightedFocusScore(sessions: ScoredSessionInput[]): WeightedScoreResult {
  const minutesByDay = new Map<string, number>();
  let rawSeconds = 0;
  let outputBonus = 0;
  let distractionPenalty = 0;

  for (const s of sessions) {
    const secs = Math.max(0, s.activeSeconds || 0);
    rawSeconds += secs;
    const dayKey = new Date(s.startedAt).toISOString().slice(0, 10);
    minutesByDay.set(dayKey, (minutesByDay.get(dayKey) ?? 0) + secs / 60);

    const paired = Math.max(0, s.pairedActionsCount || 0);
    outputBonus += Math.min(MAX_PAIRED_BONUS_PER_SESSION, paired * 5);
    distractionPenalty += Math.min(15, Math.max(0, s.distractionCount || 0) * 2);
  }

  let scoredMinutes = 0;
  for (const mins of minutesByDay.values()) {
    scoredMinutes += Math.min(MAX_DAILY_SCORED_MINUTES, Math.round(mins));
  }

  const rawMinutes = Math.round(rawSeconds / 60);
  const totalScore = Math.max(0, scoredMinutes + outputBonus - distractionPenalty);

  return {
    rawMinutes,
    scoredMinutes,
    outputBonus,
    distractionPenalty,
    totalScore,
  };
}

/**
 * Compute consecutive-day streak ending today or yesterday given a map of YYYY-MM-DD -> focused minutes.
 */
export function computeFocusStreak(
  minutesByDay: Map<string, number>,
  dailyThresholdMinutes: number = MIN_STREAK_DAY_MINUTES,
  now: Date = new Date()
): number {
  const threshold = Math.max(1, Math.min(dailyThresholdMinutes, MIN_STREAK_DAY_MINUTES));
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const todayKey = cursor.toISOString().slice(0, 10);
  if ((minutesByDay.get(todayKey) ?? 0) < threshold) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  for (let i = 0; i < 366; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if ((minutesByDay.get(key) ?? 0) < threshold) break;
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

/**
 * Get the UTC start (Monday 00:00:00.000) and end (Sunday 23:59:59.999) of the current or previous week.
 */
export function getWeekBounds(week: 'current' | 'previous' = 'current', now: Date = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = d.getUTCDay(); // 0=Sun, 1=Mon...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMonday - (week === 'previous' ? 7 : 0));
  const start = new Date(d);
  const end = new Date(d);
  end.setUTCDate(end.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  const weekKey = start.toISOString().slice(0, 10);
  return { start, end, weekKey };
}

/**
 * Format display name according to user privacy preference.
 */
export function formatLeaderboardName(
  fullName: string | undefined,
  mode: 'first_initial' | 'handle' | 'anonymous',
  handle?: string
): string {
  if (mode === 'anonymous') return 'Anonymous';
  if (mode === 'handle' && handle?.trim()) return handle.trim().slice(0, 32);
  const parts = (fullName || 'Candidate').trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]?.toUpperCase() || ''}.`;
}

export function normalizeDomainInput(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .trim();
  if (!cleaned || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleaned)) return null;
  return cleaned;
}
