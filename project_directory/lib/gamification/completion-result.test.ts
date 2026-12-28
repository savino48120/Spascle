import { describe, expect, it } from "vitest";
import { completeNodeResponseSchema } from "@/lib/validations/progress";
import { toNodeCompletionResult } from "./completion-result";

const baseAward = { xp_awarded: 10, previous_total_xp: 0, total_xp: 10, crystals: 1, current_streak: 1, is_streak_extended: true };

describe("toNodeCompletionResult", () => {
  it("maps a first completion to a saved reward", () => {
    const response = completeNodeResponseSchema.parse({ status: "completed", ...baseAward });
    expect(toNodeCompletionResult(response)).toEqual({
      status: "saved",
      reward: { xpAwarded: 10, totalXp: 10, crystals: 1, currentStreak: 1, isStreakExtended: true, levelUp: null, streakMilestone: null },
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
