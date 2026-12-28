"use client";

import { useRef, useState } from "react";
import { completeNode } from "@/services/progress/actions";
import type { NodeCompletionOptions, NodeCompletionResult } from "@/types/progress";

/**
 * Saves a finished roadmap node through the `completeNode` Server Action.
 * Calls it once per page visit (again only after a failure), so finishing,
 * closing and finishing again doesn't send repeat requests.
 *
 * @param nodeId - Roadmap node id from `ROADMAP_NODE_ID`.
 * @returns `completionResult` (`null` until the server answers) and `recordCompletion(options?)`.
 */
export function useNodeCompletion(nodeId: string) {
  const [completionResult, setCompletionResult] = useState<NodeCompletionResult | null>(null);
  const isRecordingRef = useRef(false);

  async function recordCompletion(options?: NodeCompletionOptions) {
    if (isRecordingRef.current) return;
    isRecordingRef.current = true;
    try {
      const result = await completeNode(nodeId, options);
      setCompletionResult(result);
      if (result.status === "error") isRecordingRef.current = false;
    } catch {
      setCompletionResult({ status: "error" });
      isRecordingRef.current = false;
    }
  }

  return { completionResult, recordCompletion };
}
