import { describe, expect, it } from "vitest";
import { completeNodeResponseSchema } from "@/lib/validations/progress";
import { toNodeCompletionResult, withUnlockedAchievements } from "./completion-result";

const baseAward = {
  xp_awarded: 10,
  previous_total_xp: 0,
  total_xp: 10,
  crystals: 1,
  current_streak: 1,
  is_streak_extended: true,
  streak_freezes: 0,
  streak_freezes_used: 0,
  is_streak_freeze_earned: false,
  quests_completed: [],
};

describe("toNodeCompletionResult", () => {
  it("maps a first completion to a saved reward", () => {
    const response = completeNodeResponseSchema.parse({ status: "completed", ...baseAward });
    expect(toNodeCompletionResult(response)).toEqual({
      status: "saved",
      reward: {
        xpAwarded: 10,
        totalXp: 10,
        crystals: 1,
        currentStreak: 1,
        isStreakExtended: true,
        levelUp: null,
        streakMilestone: null,
        streakFreezesUsed: 0,
        isStreakFreezeEarned: false,
        questsCompleted: [],
        achievementsUnlocked: [],
      },
    });
  });

  it("detects a level-up and a streak milestone", () => {
    const response = completeNodeResponseSchema.parse({
      status: "completed", ...baseAward, xp_awarded: 15, previous_total_xp: 40, total_xp: 55, current_streak: 7,
    });
    const { reward } = toNodeCompletionResult(response);
    expect(reward?.levelUp).toEqual({ level: 2, title: "Lab Assistant" });
    expect(reward?.streakMilestone).toBe(7);
  });

  it("names completed quests and skips unknown kinds", () => {
    const response = completeNodeResponseSchema.parse({
      status: "completed",
      ...baseAward,
      is_streak_freeze_earned: true,
      quests_completed: [
        { quest_kind: "complete-lessons", target: 1, reward_crystals: 5 },
        { quest_kind: "earn-xp", target: 30, reward_crystals: 10 },
        { quest_kind: "future-kind", target: 1, reward_crystals: 5 },
      ],
    });
    const { reward } = toNodeCompletionResult(response);
    expect(reward?.isStreakFreezeEarned).toBe(true);
    expect(reward?.questsCompleted).toEqual([
      { title: "Complete a lesson", rewardCrystals: 5 },
      { title: "Earn 30 XP", rewardCrystals: 10 },
    ]);
  });

  it("keeps statuses without rewards bare", () => {
    expect(toNodeCompletionResult(completeNodeResponseSchema.parse({ status: "locked" }))).toEqual({ status: "locked" });
    expect(toNodeCompletionResult(completeNodeResponseSchema.parse({ status: "already_completed", xp_awarded: 0 }))).toEqual({
      status: "already-saved",
    });
  });

  it("rejects malformed replies", () => {
    expect(completeNodeResponseSchema.safeParse({ status: "completed" }).success).toBe(false);
    expect(completeNodeResponseSchema.safeParse({ status: "completed", ...baseAward, total_xp: -1 }).success).toBe(false);
    expect(completeNodeResponseSchema.safeParse("completed").success).toBe(false);
  });
});

describe("withUnlockedAchievements", () => {
  it("adds unlocked achievements and the crystal total after their rewards", () => {
    const completionResult = toNodeCompletionResult(completeNodeResponseSchema.parse({ status: "completed", ...baseAward }));
    const { reward } = withUnlockedAchievements(completionResult, {
      achievements_unlocked: [{ slug: "array-wrangler", reward_crystals: 15 }, { slug: "retired-badge", reward_crystals: 5 }],
      crystals: 21,
    });
    expect(reward?.crystals).toBe(21);
    expect(reward?.achievementsUnlocked).toEqual([{ slug: "array-wrangler", title: "Array Wrangler", rewardCrystals: 15 }]);
  });

  it("leaves results without a reward unchanged", () => {
    const lockedResult = toNodeCompletionResult(completeNodeResponseSchema.parse({ status: "locked" }));
    expect(withUnlockedAchievements(lockedResult, { achievements_unlocked: [], crystals: 3 })).toEqual({ status: "locked" });
  });
});
