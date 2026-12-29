/**
 * Gamification types (project_documentation/gamification/).
 *
 * `JourneyState` is the contract between the data source and the Journey UI:
 * starter values for new learners, then Supabase from M3. Keep its shape stable so the UI
 * doesn't change when the data source does.
 */

export type RoadmapNodeType = "lesson" | "exercise" | "lab";

/**
 * See gamification_mechanics.md §9. `coming-soon` marks a step whose content
 * isn't written yet: it is never `current` and never blocks the steps after it.
 */
export type RoadmapNodeState = "completed" | "current" | "available" | "locked" | "coming-soon";

export interface RoadmapNode {
  /** `module/lesson`, `module/lesson/exercise` or `module/lab`. Matches `lesson_progress.node_slug` later. */
  id: string;
  type: RoadmapNodeType;
  state: RoadmapNodeState;
  title: string;
  href: string;
  xpReward: number;
  /** Whether the learner has reached this step: completed, current, or a skipped `coming-soon` step before the current one. */
  isReached: boolean;
}

export interface RoadmapSection {
  moduleSlug: string;
  moduleTitle: string;
  moduleDescription?: string;
  displayOrder: number;
  nodes: RoadmapNode[];
  completedNodeCount: number;
}

export interface LearnerStats {
  displayName: string;
  totalXp: number;
  crystals: number;
  currentStreak: number;
  /** Whether today already counts towards the streak. */
  hasStreakToday: boolean;
  /** Streak freezes held (0–2); each covers one missed day. */
  streakFreezes: number;
  /** Best streak ever (unlocks the streak achievements). */
  longestStreak: number;
}

/** Matches `daily_quests.quest_kind`. */
export type DailyQuestKind = "earn-xp" | "complete-lessons" | "complete-exercise" | "perfect-check" | "run-code";

export interface DailyQuest {
  id: string;
  kind: DailyQuestKind;
  title: string;
  progress: number;
  target: number;
  rewardCrystals: number;
}

/** Matches `public.achievements.slug`. */
export type AchievementSlug = "first-run" | "hello-lab" | "array-wrangler" | "plot-twist" | "steady-hands" | "unbreakable";

/** An achievement on the profile: unlocked when `unlockedAt` is set. */
export interface AchievementBadge {
  slug: AchievementSlug;
  title: string;
  description: string;
  rewardCrystals: number;
  /** ISO timestamp of the unlock, or `null` while locked. */
  unlockedAt: string | null;
}

/** An achievement an action just unlocked. */
export interface UnlockedAchievement {
  slug: AchievementSlug;
  title: string;
  rewardCrystals: number;
}

export type LeagueOutcome = "promoted" | "stayed" | "demoted";

/** One row of a weekly league leaderboard: a shortened name and XP only (no ids). */
export interface LeaderboardEntry {
  rank: number;
  /** The learner's own full name for their row; "First L." for everyone else. */
  displayName: string;
  weeklyXp: number;
  isMe: boolean;
}

/** The learner's weekly league (gamification_mechanics.md §7). */
export interface LeagueStanding {
  /** 1 (Copper) to 7 (Palladium). */
  tier: number;
  tierName: string;
  /** `null` until the learner earns XP this week and joins a cohort. */
  rank: number | null;
  weeklyXp: number;
  isOptedOut: boolean;
  /** ISO time the week ends (Monday 00:00 UTC); `null` for the starter standing. */
  weekEndsAt: string | null;
  /** Ranked cohort; empty until the learner joins. */
  leaderboard: LeaderboardEntry[];
  /** How last week's league ended, once it has closed. */
  lastWeek: { tierName: string; rank: number; outcome: LeagueOutcome } | null;
}

export interface LevelProgress {
  level: number;
  title: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  xpToNextLevel: number;
}

export interface JourneyState {
  courseTitle: string;
  /** Signed out: progress isn't saved, so the page invites the visitor to sign up. */
  isGuest: boolean;
  stats: LearnerStats;
  sections: RoadmapSection[];
  dailyQuests: DailyQuest[];
  league: LeagueStanding;
}
