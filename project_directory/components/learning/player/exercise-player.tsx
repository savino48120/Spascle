"use client";

import { PartyPopper } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { CelebrationDialog, type CelebrationNextStep } from "./celebration-dialog";
import { ExerciseCompletionContext } from "./exercise-completion";
import { PlayerTopBar } from "./player-top-bar";
import { useNodeCompletion } from "./use-node-completion";

interface ExercisePlayerProps {
  /** Roadmap node id, saved as completed when the exercise is solved. */
  nodeId: string;
  moduleLabel: string;
  exerciseTitle: string;
  /** The server-rendered exercise (problem pane and workspace pane, per field). */
  children: ReactNode;
  xpReward: number;
  nextStep: CelebrationNextStep | null;
  accountMenu?: ReactNode;
  accountPrompt?: ReactNode;
}

/**
 * Exercise page in the lesson player (M3a): opens the celebration and saves
 * the exercise as completed (M3b) the first time the learner's program prints
 * the expected output, and keeps a
 * "Finish" button so they can come back to it after closing.
 */
export function ExercisePlayer({
  nodeId,
  moduleLabel,
  exerciseTitle,
  children,
  xpReward,
  nextStep,
  accountMenu,
  accountPrompt,
}: ExercisePlayerProps) {
  const { completionStatus, recordCompletion } = useNodeCompletion(nodeId);
  const [isSolved, setIsSolved] = useState(false);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);

  function reportSolved() {
    if (isSolved) return;
    setIsSolved(true);
    setIsCelebrationOpen(true);
    void recordCompletion();
  }

  return (
    <ExerciseCompletionContext.Provider value={reportSolved}>
      <PlayerTopBar
        eyebrow={moduleLabel}
        title={exerciseTitle}
        accountMenu={accountMenu}
      />

      <main id="main-content" className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        {children}
      </main>

      {isSolved && (
        <div className="flex justify-end border-t border-border bg-surface px-4 py-3 sm:px-6">
          <Button size="lg" onClick={() => setIsCelebrationOpen(true)}>
            <PartyPopper aria-hidden />
            Finish exercise
          </Button>
        </div>
      )}

      <CelebrationDialog
        isOpen={isCelebrationOpen}
        onOpenChange={setIsCelebrationOpen}
        heading="Exercise solved!"
        completedTitle={exerciseTitle}
        xpEarned={xpReward}
        nextStep={nextStep}
        completionStatus={completionStatus}
        accountPrompt={accountPrompt}
      />
    </ExerciseCompletionContext.Provider>
  );
}
