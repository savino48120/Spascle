/**
 * Streak display rules (gamification_mechanics.md §3). The database decides
 * when a day counts (10+ XP in the learner's time zone); these helpers only
 * interpret the stored values for display.
 */

/** Streak lengths that earn a celebration. */
export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100] as const;

export interface StoredStreak {
  currentStreak: number;
  /** Latest local date (`YYYY-MM-DD`) that counted, or `null` if none has. */
  lastActiveDate: string | null;
}

export interface DisplayedStreak {
  currentStreak: number;
  /** Whether today already counts towards the streak. */
  hasStreakToday: boolean;
}

/**
 * The calendar date in a time zone, as `YYYY-MM-DD`.
 *
 * @param moment - The instant to convert.
 * @param timeZone - IANA zone, e.g. `Europe/London`. Unknown zones fall back to UTC.
 */
export function getLocalDate(moment: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(moment);
  } catch {
    return moment.toISOString().slice(0, 10);
  }
}

function getPreviousDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/**
 * The streak to show now. The stored streak is only updated when XP is
 * earned, so a streak whose last day is before yesterday has lapsed and shows 0.
 *
 * @param storedStreak - Values from `learner_stats`.
 * @param timeZone - The learner's profile time zone.
 * @param now - The current instant (injectable for tests).
 *
 * @example
 * // last counted yesterday: still alive, but today doesn't count yet
 * getDisplayedStreak({ currentStreak: 4, lastActiveDate: "2026-03-01" }, "UTC", new Date("2026-03-02T10:00:00Z"));
 * // { currentStreak: 4, hasStreakToday: false }
 */
export function getDisplayedStreak(storedStreak: StoredStreak, timeZone: string, now: Date): DisplayedStreak {
  if (!storedStreak.lastActiveDate) return { currentStreak: 0, hasStreakToday: false };

  const today = getLocalDate(now, timeZone);
  if (storedStreak.lastActiveDate >= today) return { currentStreak: storedStreak.currentStreak, hasStreakToday: true };
  if (storedStreak.lastActiveDate === getPreviousDate(today)) return { currentStreak: storedStreak.currentStreak, hasStreakToday: false };
  return { currentStreak: 0, hasStreakToday: false };
}

/**
 * The milestone just reached, if the streak was extended to exactly one.
 *
 * @returns The milestone length, or `null`.
 */
export function getReachedStreakMilestone(currentStreak: number, isStreakExtended: boolean): number | null {
  if (!isStreakExtended) return null;
  return STREAK_MILESTONES.find((milestone) => milestone === currentStreak) ?? null;
}
