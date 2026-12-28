import { getLevelProgress } from "@/lib/gamification/levels";
import { toCompletedQuests } from "@/lib/gamification/quests";
import { getReachedStreakMilestone } from "@/lib/gamification/streaks";
import type { CompleteNodeResponse } from "@/lib/validations/progress";
import type { NodeCompletionResult, NodeCompletionStatus } from "@/types/progress";

const STATUS_FROM_DATABASE: Record<CompleteNodeResponse["status"], NodeCompletionStatus> = {
  completed: "saved",
  already_completed: "already-saved",
  locked: "locked",
  unknown_node: "unknown",
  rate_limited: "rate-limited",
};

/**
 * Turns `complete_node`'s reply into what the celebration shows, working out
 * a level-up (same curve as the level card) and a streak milestone.
 *
 * @param databaseResponse - The validated jsonb from `complete_node`.
 * @returns The status, plus the reward when XP fields are present.
 */
export function toNodeCompletionResult(databaseResponse: CompleteNodeResponse): NodeCompletionResult {
  const status = STATUS_FROM_DATABASE[databaseResponse.status];
  if (!("total_xp" in databaseResponse)) return { status };

  const previousLevel = getLevelProgress(databaseResponse.previous_total_xp).level;
  const currentLevelProgress = getLevelProgress(databaseResponse.total_xp);

  return {
    status,
    reward: {
      xpAwarded: databaseResponse.xp_awarded,
      totalXp: databaseResponse.total_xp,
      crystals: databaseResponse.crystals,
      currentStreak: databaseResponse.current_streak,
      isStreakExtended: databaseResponse.is_streak_extended,
      levelUp:
        currentLevelProgress.level > previousLevel ? { level: currentLevelProgress.level, title: currentLevelProgress.title } : null,
      streakMilestone: getReachedStreakMilestone(databaseResponse.current_streak, databaseResponse.is_streak_extended),
      streakFreezesUsed: databaseResponse.streak_freezes_used,
      isStreakFreezeEarned: databaseResponse.is_streak_freeze_earned,
      questsCompleted: toCompletedQuests(databaseResponse.quests_completed),
    },
  };
}
