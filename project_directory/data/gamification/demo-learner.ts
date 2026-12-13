import type { DailyQuest, LeagueStanding, LearnerStats } from "@/types/gamification";

/**
 * Demo learner for the Phase 1 Journey prototype. Replaced by Supabase data
 * in Phase 3 (supabase_auth_and_data.md §6). Not real user data.
 */
export const DEMO_LEARNER_STATS: LearnerStats = {
  displayName: "Ada",
  totalXp: 140,
  crystals: 52,
  currentStreak: 4,
  hasStreakToday: true,
  energy: 5,
  maxEnergy: 5,
};

export const DEMO_COMPLETED_NODE_IDS: readonly string[] = [
  "introduction-to-python/introduction-to-programming",
  "introduction-to-python/setting-up-your-python-environment",
  "introduction-to-python/your-first-python-program",
  "python-fundamentals/variables-and-data-types",
  "python-fundamentals/variables-and-data-types/exercise",
  "python-fundamentals/operators-and-expressions",
];

export const DEMO_DAILY_QUESTS: DailyQuest[] = [
  { id: "earn-xp-30", kind: "earn-xp", title: "Earn 30 XP", progress: 20, target: 30, rewardCrystals: 10 },
  { id: "complete-lessons-2", kind: "complete-lessons", title: "Complete 2 lessons", progress: 1, target: 2, rewardCrystals: 10 },
  { id: "run-code-3", kind: "run-code", title: "Run code 3 times", progress: 0, target: 3, rewardCrystals: 5 },
];

export const DEMO_LEAGUE_STANDING: LeagueStanding = {
  tierName: "Copper League",
  rank: null,
  weeklyXp: 20,
  xpToJoin: 50,
};
