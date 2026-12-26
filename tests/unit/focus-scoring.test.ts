import { describe, expect, it } from 'vitest';
import {
  MAX_DAILY_SCORED_MINUTES,
  MAX_HEARTBEAT_DELTA_SECONDS,
  clampHeartbeatDelta,
  computeFocusStreak,
  computeWeightedFocusScore,
  formatLeaderboardName,
  getWeekBounds,
  normalizeDomainInput,
} from '@/lib/focus/scoring';

describe('focus scoring helpers', () => {
  it('clamps heartbeat deltas to wall-clock elapsed time and max window', () => {
    const t0 = new Date('2026-12-27T10:00:00.000Z');
    const t30 = new Date('2026-12-27T10:00:30.000Z');
    const t600 = new Date('2026-12-27T10:10:00.000Z');

    expect(clampHeartbeatDelta(t0, t30)).toBe(30);
    expect(clampHeartbeatDelta(t0, t600)).toBe(MAX_HEARTBEAT_DELTA_SECONDS);
    expect(clampHeartbeatDelta(t30, t0)).toBe(0);
  });

  it('caps daily scored minutes at 8h and caps paired output bonus per session', () => {
    const result = computeWeightedFocusScore([
      {
        startedAt: new Date('2026-12-27T08:00:00.000Z'),
        activeSeconds: 600 * 60, // 10 hours in one day
        pairedActionsCount: 20, // should cap at 25 bonus points
        distractionCount: 2,
      },
    ]);

    expect(result.rawMinutes).toBe(600);
    expect(result.scoredMinutes).toBe(MAX_DAILY_SCORED_MINUTES);
    expect(result.outputBonus).toBe(25);
    expect(result.distractionPenalty).toBe(4);
    expect(result.totalScore).toBe(MAX_DAILY_SCORED_MINUTES + 25 - 4);
  });

  it('computes consecutive-day streaks allowing yesterday if today is not finished yet', () => {
    const now = new Date('2026-12-27T09:00:00.000Z');
    const map = new Map<string, number>([
      ['2026-12-26', 60],
      ['2026-12-25', 30],
      ['2026-12-24', 45],
    ]);
    expect(computeFocusStreak(map, 120, now)).toBe(3);

    map.set('2026-12-27', 25);
    expect(computeFocusStreak(map, 120, now)).toBe(4);
  });

  it('returns Monday-to-Sunday UTC week bounds', () => {
    const sun = new Date('2026-12-27T12:00:00.000Z'); // Sunday
    const { weekKey, start, end } = getWeekBounds('current', sun);
    expect(weekKey).toBe('2026-12-21');
    expect(start.getUTCDay()).toBe(1);
    expect(end.getUTCDay()).toBe(0);
  });

  it('formats leaderboard display names per privacy mode and normalizes domains', () => {
    expect(formatLeaderboardName('Mayank Verma', 'first_initial')).toBe('Mayank V.');
    expect(formatLeaderboardName('Mayank Verma', 'handle', 'mv_coder')).toBe('mv_coder');
    expect(formatLeaderboardName('Mayank Verma', 'anonymous')).toBe('Anonymous');

    expect(normalizeDomainInput('https://www.YouTube.com/watch?v=123')).toBe('youtube.com');
    expect(normalizeDomainInput('not a domain')).toBeNull();
  });
});
