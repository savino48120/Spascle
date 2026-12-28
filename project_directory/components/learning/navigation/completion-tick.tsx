"use client";

import { CircleCheck } from "lucide-react";
import { Suspense, use } from "react";

interface CompletionTickProps {
  nodeId: string;
  /** Resolves to the learner's completed node ids; omitted or empty for guests. */
  completedNodeIdsPromise?: Promise<string[]>;
}

/**
 * A tick after a course link when the learner has completed that step (M3b).
 * Progress streams in after the cached page, so nothing shows until it arrives.
 */
export function CompletionTick({ nodeId, completedNodeIdsPromise }: CompletionTickProps) {
  if (!completedNodeIdsPromise) return null;
  return (
    <Suspense fallback={null}>
      <ResolvedCompletionTick nodeId={nodeId} completedNodeIdsPromise={completedNodeIdsPromise} />
    </Suspense>
  );
}

function ResolvedCompletionTick({ nodeId, completedNodeIdsPromise }: Required<CompletionTickProps>) {
  const completedNodeIds = use(completedNodeIdsPromise);
  if (!completedNodeIds.includes(nodeId)) return null;
  return (
    <>
      <CircleCheck aria-hidden className="size-4 shrink-0 text-success" />
      <span className="sr-only">(completed)</span>
    </>
  );
}
