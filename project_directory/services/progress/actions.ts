"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/lib/constants/routes";
import { toNodeCompletionResult, withUnlockedAchievements } from "@/lib/gamification/completion-result";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  completeNodeResponseSchema,
  nodeCompletionOptionsSchema,
  roadmapNodeIdSchema,
  syncAchievementsResponseSchema,
} from "@/lib/validations/progress";
import { getCurrentUser } from "@/services/auth/get-current-user";
import type { NodeCompletionResult } from "@/types/progress";

/**
 * Records that the signed-in learner finished a roadmap node (lesson,
 * exercise or lab) and awards XP. A public endpoint: input is validated here,
 * the user is verified with `getClaims()`, and `complete_node()` in the
 * database enforces publication, roadmap order, idempotency, rate and review
 * limits, and updates XP, crystals and the streak. After an award,
 * `sync_my_achievements()` unlocks any achievement the learner has now earned.
 *
 * @param nodeId - Roadmap node id, e.g. `python-fundamentals/strings/exercise`.
 * @param options - Facts reported by the browser, e.g. a first-try knowledge check (decision D3).
 * @returns What happened and, when saved, the reward; guests get `guest` and nothing is saved.
 */
export async function completeNode(nodeId: unknown, options?: unknown): Promise<NodeCompletionResult> {
  const parsedNodeId = roadmapNodeIdSchema.safeParse(nodeId);
  const parsedOptions = nodeCompletionOptionsSchema.safeParse(options);
  if (!parsedNodeId.success || !parsedOptions.success) return { status: "unknown" };

  const currentUser = await getCurrentUser();
  if (!currentUser) return { status: "guest" };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "guest" };

  const { data: databaseResponse, error } = await supabase.rpc("complete_node", {
    target_node_id: parsedNodeId.data,
    is_knowledge_check_first_try: parsedOptions.data?.isKnowledgeCheckFirstTry ?? false,
  });
  if (error) {
    console.error("[progress] complete_node failed:", error.code);
    return { status: error.code === "42501" ? "guest" : "error" };
  }

  const parsedResponse = completeNodeResponseSchema.safeParse(databaseResponse);
  if (!parsedResponse.success) {
    console.error("[progress] Unexpected complete_node response shape");
    return { status: "error" };
  }

  const completionResult = toNodeCompletionResult(parsedResponse.data);
  if (!completionResult.reward || completionResult.reward.xpAwarded === 0) return completionResult;

  revalidatePath(ROUTES.journey);
  revalidatePath(ROUTES.profile);
  const { data: syncResponse, error: syncError } = await supabase.rpc("sync_my_achievements");
  const parsedSyncResponse = syncAchievementsResponseSchema.safeParse(syncResponse);
  if (syncError || !parsedSyncResponse.success) {
    // The completion is saved; achievements catch up on the next sync.
    console.error("[achievements] sync_my_achievements failed:", syncError?.code ?? "unexpected shape");
    return completionResult;
  }
  return withUnlockedAchievements(completionResult, parsedSyncResponse.data);
}
