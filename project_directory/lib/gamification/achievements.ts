import type { AchievementBadge, AchievementSlug, UnlockedAchievement } from "@/types/gamification";

interface AchievementDefinition {
  slug: AchievementSlug;
  title: string;
  /** How to unlock it, shown on locked and unlocked badges. */
  description: string;
  /** Crystals granted once on unlock; must match `public.achievements` (checked by the database tests). */
  rewardCrystals: number;
}

/** The achievement catalogue (gamification_mechanics.md §8), in display order. */
export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { slug: "first-run", title: "First Run", description: "Run your first Python program.", rewardCrystals: 5 },
  { slug: "hello-lab", title: "Hello, Lab", description: "Complete your first lab.", rewardCrystals: 20 },
  { slug: "array-wrangler", title: "Array Wrangler", description: "Finish the NumPy lessons.", rewardCrystals: 15 },
  { slug: "plot-twist", title: "Plot Twist", description: "Draw your first Matplotlib chart.", rewardCrystals: 10 },
  { slug: "steady-hands", title: "Steady Hands", description: "Keep a 7-day streak.", rewardCrystals: 15 },
  { slug: "unbreakable", title: "Unbreakable", description: "Keep a 30-day streak.", rewardCrystals: 50 },
];

function findAchievement(slug: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.slug === slug);
}

/**
 * Every achievement as a badge, unlocked or not, in catalogue order.
 *
 * @param unlockedRows - The learner's `user_achievements` rows; unknown slugs are ignored.
 */
export function toAchievementBadges(
  unlockedRows: readonly { achievement_slug: string; unlocked_at: string }[],
): AchievementBadge[] {
  return ACHIEVEMENTS.map((achievement) => ({
    ...achievement,
    unlockedAt: unlockedRows.find((unlockedRow) => unlockedRow.achievement_slug === achievement.slug)?.unlocked_at ?? null,
  }));
}

/**
 * Achievements an action just unlocked, for toasts and the celebration.
 *
 * @param unlockedReplies - `achievements_unlocked` from the database reply; unknown slugs are skipped.
 */
export function toUnlockedAchievements(unlockedReplies: readonly { slug: string; reward_crystals: number }[]): UnlockedAchievement[] {
  return unlockedReplies.flatMap((unlockedReply) => {
    const achievement = findAchievement(unlockedReply.slug);
    return achievement ? [{ slug: achievement.slug, title: achievement.title, rewardCrystals: unlockedReply.reward_crystals }] : [];
  });
}
