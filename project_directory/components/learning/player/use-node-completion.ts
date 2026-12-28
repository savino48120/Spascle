"use client";

import { useRef, useState } from "react";
import { completeNode } from "@/services/progress/actions";
import type { NodeCompletionStatus } from "@/types/progress";

/**
 * Saves a finished roadmap node through the `completeNode` Server Action.
 * Calls it once per page visit (again only after a failure), so finishing,
 * closing and finishing again doesn't send repeat requests.
 *
 * @param nodeId - Roadmap node id from `ROADMAP_NODE_ID`.
 * @returns `completionStatus` (`null` until the server answers) and `recordCompletion()`.
 */
export function useNodeCompletion(nodeId: string) {
  const [completionStatus, setCompletionStatus] = useState<NodeCompletionStatus | null>(null);
  const isRecordingRef = useRef(false);

  async function recordCompletion() {
    if (isRecordingRef.current) return;
    isRecordingRef.current = true;
    try {
      const { status } = await completeNode(nodeId);
      setCompletionStatus(status);
      if (status === "error") isRecordingRef.current = false;
    } catch {
      setCompletionStatus("error");
      isRecordingRef.current = false;
    }
  }

  return { completionStatus, recordCompletion };
}
