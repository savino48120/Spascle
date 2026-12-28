import "server-only";
import { toAchievementBadges } from "@/lib/gamification/achievements";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AchievementBadge } from "@/types/gamification";

/**
 * Every achievement, marked unlocked where the signed-in learner has it (RLS
 * limits the query to their own rows). Guests and read failures get all locked.
 *
 * @param userId - The signed-in learner, or `null` for a guest.
 */
export async function getAchievementBadges(userId: string | null): Promise<AchievementBadge[]> {
  if (!userId) return toAchievementBadges([]);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return toAchievementBadges([]);

  const { data: unlockedRows, error } = await supabase
    .from("user_achievements")
    .select("achievement_slug, unlocked_at")
    .eq("user_id", userId);
  if (error) {
    console.error("[achievements] Could not load achievements:", error.code);
    return toAchievementBadges([]);
  }
  return toAchievementBadges(unlockedRows);
}
