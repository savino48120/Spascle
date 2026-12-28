import type { DailyQuest, LeagueStanding, LearnerStats } from "@/types/gamification";

/**
 * What a learner sees before they have any saved progress: guests and newly
 * signed-up learners (decision D2). Replaced field by field as progress (M3),
 * XP and streaks (M4), quests (M5) and leagues (M7) go live.
 */

export function createStarterStats(displayName: string): LearnerStats {
  return { displayName, totalXp: 0, crystals: 0, currentStreak: 0, hasStreakToday: false, streakFreezes: 0, longestStreak: 0 };
}

export const STARTER_DAILY_QUESTS: readonly DailyQuest[] = [
  { id: "earn-xp-20", kind: "earn-xp", title: "Earn 20 XP", progress: 0, target: 20, rewardCrystals: 5 },
  { id: "complete-lessons-1", kind: "complete-lessons", title: "Complete a lesson", progress: 0, target: 1, rewardCrystals: 5 },
  { id: "run-code-3", kind: "run-code", title: "Run code 3 times", progress: 0, target: 3, rewardCrystals: 5 },
];

export const STARTER_LEAGUE_STANDING: LeagueStanding = {
  tierName: "Copper League",
  rank: null,
  weeklyXp: 0,
  xpToJoin: 50,
};
