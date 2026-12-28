import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/services/auth/get-current-user";

/**
 * Roadmap node ids the signed-in learner has completed (RLS limits the query
 * to their own rows). Memoised per request, so the sidebar, overview and
 * Journey share one query.
 *
 * @returns The ids, or an empty list for guests or when progress can't be read.
 */
export const getCompletedNodeIds = cache(async (): Promise<string[]> => {
  const currentUser = await getCurrentUser();
  if (!currentUser) return [];

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: progressRows, error } = await supabase.from("lesson_progress").select("node_id").eq("user_id", currentUser.id);
  if (error) {
    console.error("[progress] Could not load progress:", error.code);
    return [];
  }
  return progressRows.map((progressRow) => progressRow.node_id);
});
