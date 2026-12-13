import type { LevelProgress } from "@/types/gamification";

/** Level titles from gamification_mechanics.md §2, indexed by level − 1. */
const LEVEL_TITLES = [
  "Curious Mind",
  "Lab Assistant",
  "Junior Researcher",
  "Research Engineer",
  "Data Wrangler",
  "Simulation Specialist",
  "Principal Investigator",
  "Lab Director",
  "Lab Director",
] as const;

const SENIOR_LEVEL_TITLE = "Distinguished Scientist";

/**
 * XP needed to go from `level` to `level + 1`: 50, 75, 100, ...
 *
 * @param level - The current level, starting at 1.
 */
export function getXpRequiredForLevel(level: number): number {
  return 50 + 25 * (level - 1);
}

/** Display title for a level (gamification_mechanics.md §2). */
export function getLevelTitle(level: number): string {
  return LEVEL_TITLES[level - 1] ?? SENIOR_LEVEL_TITLE;
}

/**
 * Works out the learner's level and progress towards the next one.
 *
 * Display-only: the authoritative level comes from the server in Phase 3,
 * using the same curve.
 *
 * @param totalXp - Lifetime XP; negative or fractional values are clamped/floored.
 * @returns Level, title and XP progress within the level.
 *
 * @example
 * getLevelProgress(140); // { level: 3, title: "Junior Researcher", xpIntoLevel: 15, xpForNextLevel: 100, xpToNextLevel: 85 }
 */
export function getLevelProgress(totalXp: number): LevelProgress {
  let remainingXp = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (remainingXp >= getXpRequiredForLevel(level)) {
    remainingXp -= getXpRequiredForLevel(level);
    level += 1;
  }

  const xpForNextLevel = getXpRequiredForLevel(level);
  return {
    level,
    title: getLevelTitle(level),
    xpIntoLevel: remainingXp,
    xpForNextLevel,
    xpToNextLevel: xpForNextLevel - remainingXp,
  };
}
