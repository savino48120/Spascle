import "server-only";
import { getDisplayedStreak } from "@/lib/gamification/streaks";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LearnerProfile } from "@/services/profile/get-current-profile";
import type { LearnerStats } from "@/types/gamification";

/**
 * The signed-in learner's XP, crystals and streak (RLS limits the query to
 * their own row). A learner with no XP yet has no row and gets zeros.
 *
 * @param learnerProfile - The current learner (for the name and time zone).
 * @returns Stats for the stats bar and level card; zeros if they can't be read.
 */
export async function getLearnerStats(learnerProfile: LearnerProfile): Promise<LearnerStats> {
  const emptyStats: LearnerStats = { displayName: learnerProfile.displayName, totalXp: 0, crystals: 0, currentStreak: 0, hasStreakToday: false, streakFreezes: 0, longestStreak: 0 };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return emptyStats;

  const { data: statsRow, error } = await supabase
    .from("learner_stats")
    .select("total_xp, crystals, current_streak, longest_streak, streak_freezes, last_active_date")
    .eq("user_id", learnerProfile.userId)
    .maybeSingle();
  if (error) {
    console.error("[stats] Could not load learner stats:", error.code);
    return emptyStats;
  }
  if (!statsRow) return emptyStats;

  const displayedStreak = getDisplayedStreak(
    { currentStreak: statsRow.current_streak, lastActiveDate: statsRow.last_active_date, streakFreezes: statsRow.streak_freezes },
    learnerProfile.timeZone,
    new Date(),
  );
  return {
    displayName: learnerProfile.displayName,
    totalXp: statsRow.total_xp,
    crystals: statsRow.crystals,
    streakFreezes: statsRow.streak_freezes,
    longestStreak: statsRow.longest_streak,
    ...displayedStreak,
  };
}
