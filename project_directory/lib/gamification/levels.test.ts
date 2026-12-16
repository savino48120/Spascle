import { describe, expect, it } from "vitest";
import { getLevelProgress, getLevelTitle, getXpRequiredForLevel } from "./levels";

describe("getXpRequiredForLevel", () => {
  it("follows 50 + 25 × (level − 1)", () => {
    expect([1, 2, 3, 7].map(getXpRequiredForLevel)).toEqual([50, 75, 100, 200]);
  });
});

describe("getLevelTitle", () => {
  it("uses the titles from gamification_mechanics.md §2", () => {
    expect(getLevelTitle(1)).toBe("Curious Mind");
    expect(getLevelTitle(7)).toBe("Principal Investigator");
    expect(getLevelTitle(8)).toBe("Lab Director");
    expect(getLevelTitle(10)).toBe("Distinguished Scientist");
    expect(getLevelTitle(40)).toBe("Distinguished Scientist");
  });
});

describe("getLevelProgress", () => {
  it("starts at level 1 with no XP", () => {
    expect(getLevelProgress(0)).toEqual({
      level: 1,
      title: "Curious Mind",
      xpIntoLevel: 0,
      xpForNextLevel: 50,
      xpToNextLevel: 50,
    });
  });

  it.each([
    [49, 1],
    [50, 2],
    [124, 2],
    [125, 3],
    [350, 5],
    [675, 7],
  ])("puts %i XP at level %i", (totalXp, expectedLevel) => {
    expect(getLevelProgress(totalXp).level).toBe(expectedLevel);
  });

  it("reports progress within the level", () => {
    expect(getLevelProgress(140)).toMatchObject({ level: 3, xpIntoLevel: 15, xpForNextLevel: 100, xpToNextLevel: 85 });
  });

  it("clamps negative XP and floors fractional XP", () => {
    expect(getLevelProgress(-20).level).toBe(1);
    expect(getLevelProgress(49.9).level).toBe(1);
  });
});
