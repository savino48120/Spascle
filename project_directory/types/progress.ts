/**
 * Outcome of `completeNode`, shown in the celebration dialog.
 *
 * - `saved`: recorded now. `already-saved`: recorded before.
 * - `guest`: signed out or accounts are off; nothing is saved (decision D6).
 * - `locked`: earlier roadmap steps are not finished, so this one isn't recorded yet (D7).
 * - `unknown`: not a published roadmap node. `rate-limited`: too many completions in a minute.
 * - `error`: the save failed; the learner can carry on.
 */
export type NodeCompletionStatus = "saved" | "already-saved" | "guest" | "locked" | "unknown" | "rate-limited" | "error";

export interface NodeCompletionResult {
  status: NodeCompletionStatus;
}
