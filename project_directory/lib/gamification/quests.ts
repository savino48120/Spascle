import type { DailyQuest, DailyQuestKind } from "@/types/gamification";
import type { CompletedQuest } from "@/types/progress";

/** Crystals a streak freeze costs (same as `buy_streak_freeze()` in the database). */
export const STREAK_FREEZE_PRICE = 20;

/** Most streak freezes a learner can hold. */
export const MAX_STREAK_FREEZES = 2;

/**
 * The quest's title as shown on cards, e.g. "Earn 30 XP" or "Complete 2 lessons".
 *
 * @param questKind - The quest's kind (`daily_quests.quest_kind`).
 * @param target - How many are needed.
 */
export function getQuestTitle(questKind: DailyQuestKind, target: number): string {
  switch (questKind) {
    case "earn-xp":
      return `Earn ${target} XP`;
    case "complete-lessons":
      return target === 1 ? "Complete a lesson" : `Complete ${target} lessons`;
    case "complete-exercise":
      return target === 1 ? "Pass a coding exercise" : `Pass ${target} coding exercises`;
    case "perfect-check":
      return "Ace a knowledge check first try";
    case "run-code":
      return `Run code ${target} times`;
  }
}

/** A `daily_quests` row as returned by `get_daily_quests()`. */
export interface DailyQuestRow {
  quest_date: string;
  slot: number;
  quest_kind: string;
  target: number;
  reward_crystals: number;
  progress: number;
}

const QUEST_KINDS: readonly DailyQuestKind[] = ["earn-xp", "complete-lessons", "complete-exercise", "perfect-check", "run-code"];

function isDailyQuestKind(questKind: string): questKind is DailyQuestKind {
  return QUEST_KINDS.some((knownKind) => knownKind === questKind);
}

/**
 * Turns database rows into the cards' `DailyQuest` shape, skipping any kind
 * this version of the app doesn't know (so a newer database can't break the page).
 */
export function toDailyQuests(questRows: readonly DailyQuestRow[]): DailyQuest[] {
  return questRows.flatMap((questRow) => {
    if (!isDailyQuestKind(questRow.quest_kind)) return [];
    return [
      {
        id: `${questRow.quest_date}-${questRow.slot}`,
        kind: questRow.quest_kind,
        title: getQuestTitle(questRow.quest_kind, questRow.target),
        progress: questRow.progress,
        target: questRow.target,
        rewardCrystals: questRow.reward_crystals,
      },
    ];
  });
}

/**
 * Quests an award just finished, as titles and rewards for the celebration.
 *
 * @param completedQuestRows - `quests_completed` from the database reply.
 */
export function toCompletedQuests(
  completedQuestRows: readonly { quest_kind: string; target: number; reward_crystals: number }[],
): CompletedQuest[] {
  return completedQuestRows.flatMap((completedQuestRow) =>
    isDailyQuestKind(completedQuestRow.quest_kind)
      ? [{ title: getQuestTitle(completedQuestRow.quest_kind, completedQuestRow.target), rewardCrystals: completedQuestRow.reward_crystals }]
      : [],
  );
}
