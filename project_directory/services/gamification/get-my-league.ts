import "server-only";
import { toLeagueStanding } from "@/lib/gamification/leagues";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { myLeagueResponseSchema } from "@/lib/validations/leagues";
import type { LeagueStanding } from "@/types/gamification";

/**
 * The signed-in learner's league this week: tier, rank, leaderboard and last
 * week's result. `get_my_league()` returns shortened names and XP only.
 *
 * @returns The standing, or `null` when it can't be loaded (callers show the starter standing).
 */
export async function getMyLeague(): Promise<LeagueStanding | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: leagueReply, error } = await supabase.rpc("get_my_league");
  if (error) {
    console.error("[leagues] Could not load the league:", error.code);
    return null;
  }

  const parsedReply = myLeagueResponseSchema.safeParse(leagueReply);
  if (!parsedReply.success) {
    console.error("[leagues] Unexpected league reply shape.");
    return null;
  }
  return toLeagueStanding(parsedReply.data);
}
