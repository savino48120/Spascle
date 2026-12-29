import type { MyLeagueResponse } from "@/lib/validations/leagues";
import type { LeagueStanding } from "@/types/gamification";

/** League tiers, lowest first; a tier number is its index + 1 (`learner_stats.league_tier`). */
export const LEAGUE_TIER_NAMES = ["Copper", "Bronze", "Silver", "Gold", "Platinum", "Titanium", "Palladium"] as const;

/** The most learners in one weekly cohort (same as `join_league_week()`). */
export const LEAGUE_COHORT_SIZE = 30;

/** How many from the top move up a tier when the week closes. */
export const LEAGUE_PROMOTION_COUNT = 7;

/** How many from the bottom move down a tier (never below Copper). */
export const LEAGUE_DEMOTION_COUNT = 5;

/**
 * The tier's display name, e.g. "Silver League".
 *
 * @param tier - 1 (Copper) to 7 (Palladium); out-of-range values are clamped.
 */
export function getLeagueTierName(tier: number): string {
  const tierIndex = Math.min(Math.max(Math.round(tier), 1), LEAGUE_TIER_NAMES.length) - 1;
  return `${LEAGUE_TIER_NAMES[tierIndex]} League`;
}

/**
 * When the league week containing `now` ends: the next Monday, 00:00 UTC.
 *
 * @returns An ISO timestamp.
 */
export function getLeagueWeekEnd(now: Date = new Date()): string {
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  const weekStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysSinceMonday);
  return new Date(weekStart + 7 * 24 * 60 * 60 * 1000).toISOString();
}

/** A learner's league before they have any saved progress: Copper, not yet placed. */
export function createStarterLeagueStanding(now: Date = new Date()): LeagueStanding {
  return {
    tier: 1,
    tierName: getLeagueTierName(1),
    rank: null,
    weeklyXp: 0,
    isOptedOut: false,
    weekEndsAt: getLeagueWeekEnd(now),
    leaderboard: [],
    lastWeek: null,
  };
}

/** Maps a validated `get_my_league()` reply to the UI's `LeagueStanding`. */
export function toLeagueStanding(reply: MyLeagueResponse): LeagueStanding {
  return {
    tier: reply.tier,
    tierName: getLeagueTierName(reply.tier),
    rank: reply.rank,
    weeklyXp: reply.weekly_xp,
    isOptedOut: reply.is_opted_out,
    weekEndsAt: new Date(reply.week_ends_at).toISOString(),
    leaderboard: reply.leaderboard.map((entry) => ({
      rank: entry.rank,
      displayName: entry.display_name,
      weeklyXp: entry.weekly_xp,
      isMe: entry.is_me,
    })),
    lastWeek: reply.last_week && {
      tierName: getLeagueTierName(reply.last_week.tier),
      rank: reply.last_week.rank,
      outcome: reply.last_week.outcome,
    },
  };
}

/** Where a leaderboard rank sits once the week closes. */
export type LeagueZone = "promotion" | "safe" | "demotion";

/**
 * The zone a rank falls in, with the same rules as `close_finished_leagues()`:
 * top 7 promote (not from Palladium), bottom 5 demote (not from Copper).
 *
 * @param rank - 1-based rank in the cohort.
 * @param cohortSize - Learners in the cohort.
 * @param tier - The cohort's tier.
 */
export function getLeagueZone(rank: number, cohortSize: number, tier: number): LeagueZone {
  if (rank <= LEAGUE_PROMOTION_COUNT && tier < LEAGUE_TIER_NAMES.length) return "promotion";
  if (rank > cohortSize - LEAGUE_DEMOTION_COUNT && tier > 1) return "demotion";
  return "safe";
}
