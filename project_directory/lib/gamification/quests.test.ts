import { describe, expect, it } from "vitest";
import { getQuestTitle, toDailyQuests } from "./quests";

describe("getQuestTitle", () => {
  it("names each quest kind, singular and plural", () => {
    expect(getQuestTitle("earn-xp", 50)).toBe("Earn 50 XP");
    expect(getQuestTitle("complete-lessons", 1)).toBe("Complete a lesson");
    expect(getQuestTitle("complete-lessons", 3)).toBe("Complete 3 lessons");
    expect(getQuestTitle("complete-exercise", 1)).toBe("Pass a coding exercise");
    expect(getQuestTitle("perfect-check", 1)).toBe("Ace a knowledge check first try");
    expect(getQuestTitle("run-code", 3)).toBe("Run code 3 times");
  });
});

describe("toDailyQuests", () => {
  it("maps rows to cards in order and drops unknown kinds", () => {
    const questRows = [
      { quest_date: "2026-12-28", slot: 1, quest_kind: "earn-xp", target: 20, reward_crystals: 5, progress: 12 },
      { quest_date: "2026-12-28", slot: 2, quest_kind: "something-new", target: 1, reward_crystals: 5, progress: 0 },
      { quest_date: "2026-12-28", slot: 3, quest_kind: "run-code", target: 3, reward_crystals: 5, progress: 3 },
    ];
    expect(toDailyQuests(questRows)).toEqual([
      { id: "2026-12-28-1", kind: "earn-xp", title: "Earn 20 XP", progress: 12, target: 20, rewardCrystals: 5 },
      { id: "2026-12-28-3", kind: "run-code", title: "Run code 3 times", progress: 3, target: 3, rewardCrystals: 5 },
    ]);
  });
});
