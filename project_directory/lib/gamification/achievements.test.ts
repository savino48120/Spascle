import { describe, expect, it } from "vitest";
import { ACHIEVEMENTS, toAchievementBadges, toUnlockedAchievements } from "./achievements";

describe("ACHIEVEMENTS", () => {
  it("lists the six achievements from gamification_mechanics.md §8 with unique slugs", () => {
    expect(ACHIEVEMENTS.map((achievement) => achievement.title)).toEqual([
      "First Run",
      "Hello, Lab",
      "Array Wrangler",
      "Plot Twist",
      "Steady Hands",
      "Unbreakable",
    ]);
    expect(new Set(ACHIEVEMENTS.map((achievement) => achievement.slug)).size).toBe(ACHIEVEMENTS.length);
  });
});

describe("toAchievementBadges", () => {
  it("marks unlocked badges, keeps catalogue order and ignores unknown slugs", () => {
    const badges = toAchievementBadges([
      { achievement_slug: "unbreakable", unlocked_at: "2026-12-28T10:00:00Z" },
      { achievement_slug: "retired-badge", unlocked_at: "2026-12-01T10:00:00Z" },
    ]);
    expect(badges).toHaveLength(ACHIEVEMENTS.length);
    expect(badges.at(-1)).toMatchObject({ slug: "unbreakable", unlockedAt: "2026-12-28T10:00:00Z" });
    expect(badges.filter((badge) => badge.unlockedAt !== null)).toHaveLength(1);
  });
});

describe("toUnlockedAchievements", () => {
  it("names unlocked achievements with the database's reward and skips unknown slugs", () => {
    expect(
      toUnlockedAchievements([
        { slug: "first-run", reward_crystals: 5 },
        { slug: "retired-badge", reward_crystals: 1 },
      ]),
    ).toEqual([{ slug: "first-run", title: "First Run", rewardCrystals: 5 }]);
  });
});
