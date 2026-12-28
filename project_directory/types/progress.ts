import type { UnlockedAchievement } from "@/types/gamification";

/**
 * Outcome of `completeNode`, shown in the celebration dialog.
 *
 * - `saved`: recorded now. `already-saved`: recorded before (may still earn review XP).
 * - `guest`: signed out or accounts are off; nothing is saved (decision D6).
 * - `locked`: earlier roadmap steps are not finished, so this one isn't recorded yet (D7).
 * - `unknown`: not a published roadmap node. `rate-limited`: too many completions in a minute.
 * - `error`: the save failed; the learner can carry on.
 */
export type NodeCompletionStatus = "saved" | "already-saved" | "guest" | "locked" | "unknown" | "rate-limited" | "error";

/** What a saved completion earned (M4). Present only for `saved` and `already-saved`. */
export interface NodeCompletionReward {
  /** XP from this completion: the node's XP (+ quiz bonus), review XP, or 0. */
  xpAwarded: number;
  totalXp: number;
  crystals: number;
  currentStreak: number;
  /** Today started counting towards the streak with this completion. */
  isStreakExtended: boolean;
  /** Set when this completion moved the learner up a level. */
  levelUp: { level: number; title: string } | null;
  /** Set when the streak just reached a milestone (3, 7, 14, 30, 50, 100). */
  streakMilestone: number | null;
  /** Freezes used up to keep the streak alive across missed days. */
  streakFreezesUsed: number;
  /** A freeze was earned for reaching a 7th streak day. */
  isStreakFreezeEarned: boolean;
  /** Daily quests this completion finished (their crystals are already in `crystals`). */
  questsCompleted: CompletedQuest[];
  /** Achievements this completion unlocked (their crystals are already in `crystals`). */
  achievementsUnlocked: UnlockedAchievement[];
}

/** A daily quest that has just been finished. */
export interface CompletedQuest {
  title: string;
  rewardCrystals: number;
}

export interface NodeCompletionResult {
  status: NodeCompletionStatus;
  reward?: NodeCompletionReward;
}

/** Optional facts the browser reports with a completion (decision D3: trusted, capped by the database). */
export interface NodeCompletionOptions {
  /** Every knowledge-check question answered correctly on the first attempt. Lessons only. */
  isKnowledgeCheckFirstTry?: boolean;
}
