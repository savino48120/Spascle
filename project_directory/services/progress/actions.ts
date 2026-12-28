"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/lib/constants/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { roadmapNodeIdSchema } from "@/lib/validations/progress";
import { getCurrentUser } from "@/services/auth/get-current-user";
import type { NodeCompletionResult, NodeCompletionStatus } from "@/types/progress";

const DATABASE_STATUS: Record<string, NodeCompletionStatus> = {
  completed: "saved",
  already_completed: "already-saved",
  locked: "locked",
  unknown_node: "unknown",
  rate_limited: "rate-limited",
};

/**
 * Records that the signed-in learner finished a roadmap node (lesson,
 * exercise or lab). A public endpoint: the id is validated here, the user is
 * verified with `getClaims()`, and `complete_node()` in the database enforces
 * publication, roadmap order, idempotency and the rate limit.
 *
 * @param nodeId - Roadmap node id, e.g. `python-fundamentals/strings/exercise`.
 * @returns What happened; guests get `guest` and nothing is saved.
 */
export async function completeNode(nodeId: unknown): Promise<NodeCompletionResult> {
  const parsedNodeId = roadmapNodeIdSchema.safeParse(nodeId);
  if (!parsedNodeId.success) return { status: "unknown" };

  const currentUser = await getCurrentUser();
  if (!currentUser) return { status: "guest" };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "guest" };

  const { data: databaseStatus, error } = await supabase.rpc("complete_node", { target_node_id: parsedNodeId.data });
  if (error) {
    console.error("[progress] complete_node failed:", error.code);
    return { status: error.code === "42501" ? "guest" : "error" };
  }

  const status = DATABASE_STATUS[databaseStatus] ?? "error";
  if (status === "saved") revalidatePath(ROUTES.journey);
  return { status };
}
