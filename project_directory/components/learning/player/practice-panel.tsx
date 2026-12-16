"use client";

import { SquareTerminal } from "lucide-react";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { TryItEditor } from "@/components/learning/code-editor/try-it-editor";
import { resolveDisplayedContext, useLessonContext } from "@/components/learning/context/lesson-context";
import type { StepPractice } from "@/lib/lesson-steps";
import type { CodeSample } from "@/types/lesson";

function usePracticeCodeSample(practice: StepPractice): CodeSample {
  const { requestedContext, availableContexts } = useLessonContext();
  if (practice.kind === "code") return practice.codeSample;
  const displayedContext = resolveDisplayedContext(requestedContext, availableContexts);
  return practice.variants[displayedContext] ?? practice.variants["materials-science"];
}

function PracticeEditor({ practice, stepTitle }: { practice: StepPractice; stepTitle: string }) {
  const codeSample = usePracticeCodeSample(practice);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <SquareTerminal aria-hidden className="size-5 text-primary-emphasis" />
        <h2 className="text-h4 text-foreground">Try it yourself</h2>
      </div>
      <p className="text-body-sm text-foreground-secondary">
        Run the example from &ldquo;{stepTitle}&rdquo;, then change it and see what happens.
      </p>
      {/* Keyed by code so switching field or step starts from the new example. */}
      <TryItEditor key={codeSample.code} initialCode={codeSample.code} initialStdin={codeSample.stdin} label={practice.label} />
    </div>
  );
}

/**
 * Right-hand panel of the lesson player for a reading step: a runnable
 * editor with the step's example, or Spascle with a nudge when the step has
 * no code.
 */
export function PracticePanel({ practice, stepTitle }: { practice: StepPractice | null; stepTitle: string }) {
  if (practice) return <PracticeEditor practice={practice} stepTitle={stepTitle} />;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
      <SpascleMascot pose="idle" title="Spascle" className="w-32" />
      <p className="max-w-xs text-body text-foreground-secondary">
        No code in this step. Read it through, then press <strong className="font-semibold text-foreground">Continue</strong>.
      </p>
    </div>
  );
}
