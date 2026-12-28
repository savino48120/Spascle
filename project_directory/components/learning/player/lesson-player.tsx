"use client";

import { ArrowLeft, ArrowRight, BookOpen, CircleCheck, ListChecks, Sparkles, Target } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { LessonContextSelect } from "@/components/learning/context/lesson-context-select";
import {
  EMPTY_ANSWER,
  KnowledgeCheck,
  MultipleChoiceQuestion,
  type AnswerState,
} from "@/components/learning/lesson/knowledge-check";
import { RichText } from "@/components/learning/lesson/rich-text";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { MultipleChoiceExercise } from "@/types/lesson";
import { CelebrationDialog, type CelebrationNextStep } from "./celebration-dialog";
import { PlayerTopBar } from "./player-top-bar";
import { useNodeCompletion } from "./use-node-completion";

/** One stage of the player: a reading step rendered on the server, or a checkpoint question (decision D11). */
export type RenderedLessonStage =
  | {
      kind: "step";
      title: string;
      content: ReactNode;
      /** The step's "Try it" panel (`PracticePanel`). */
      practicePanel: ReactNode;
    }
  | { kind: "checkpoint"; question: MultipleChoiceExercise };

interface LessonPlayerProps {
  /** Roadmap node id, saved as completed when the lesson is finished. */
  nodeId: string;
  moduleLabel: string;
  lessonTitle: string;
  learningObjectives: string[];
  stages: RenderedLessonStage[];
  quizQuestions: MultipleChoiceExercise[];
  xpReward: number;
  nextStep: CelebrationNextStep | null;
  accountMenu?: ReactNode;
  accountPrompt?: ReactNode;
}

type QuizPhase = "intro" | "questions";

/**
 * The lesson player (M3a, decisions D9 and D11): one short step at a time
 * with the step's example runnable beside it, one-question checkpoints between
 * long stretches of reading, a "Key points" tab, then an optional quick check
 * and a celebration, which saves the lesson as completed for signed-in
 * learners (M3b). Every step is in the HTML (hidden when not
 * current) so search engines and in-page search still see the whole lesson.
 */
export function LessonPlayer({
  nodeId,
  moduleLabel,
  lessonTitle,
  learningObjectives,
  stages,
  quizQuestions,
  xpReward,
  nextStep,
  accountMenu,
  accountPrompt,
}: LessonPlayerProps) {
  const hasQuiz = quizQuestions.length > 0;
  const quizStageIndex = stages.length;
  const stageCount = stages.length + (hasQuiz ? 1 : 0);
  const readingStepCount = stages.filter((stage) => stage.kind === "step").length;

  const { completionResult, recordCompletion } = useNodeCompletion(nodeId);
  const [stageIndex, setStageIndex] = useState(0);
  const [quizPhase, setQuizPhase] = useState<QuizPhase>("intro");
  const [isLessonFinished, setIsLessonFinished] = useState(false);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("lesson");
  const [checkpointAnswers, setCheckpointAnswers] = useState<Record<number, AnswerState>>({});
  const stageHeadingRef = useRef<HTMLHeadingElement>(null);
  const lessonPaneRef = useRef<HTMLDivElement>(null);
  const playerMainRef = useRef<HTMLElement>(null);
  const hasNavigatedRef = useRef(false);

  const isQuizStage = hasQuiz && stageIndex === quizStageIndex;
  const currentStage = isQuizStage ? null : stages[stageIndex];
  const isLastStage = stageIndex === stages.length - 1;
  const isCheckpointStage = currentStage?.kind === "checkpoint";
  const isCheckpointPassed =
    currentStage?.kind === "checkpoint" &&
    checkpointAnswers[stageIndex]?.checkedOptionId === currentStage.question.correctOptionId;

  // After Back/Continue, start the new step at its top and move focus to its heading.
  useEffect(() => {
    if (!hasNavigatedRef.current) return;
    lessonPaneRef.current?.scrollTo({ top: 0 });
    playerMainRef.current?.scrollTo({ top: 0 });
    stageHeadingRef.current?.focus({ preventScroll: true });
  }, [stageIndex]);

  function goToStage(nextStageIndex: number) {
    hasNavigatedRef.current = true;
    setActiveTab("lesson");
    setStageIndex(nextStageIndex);
  }

  function finishLesson(correctCount: number | null, isKnowledgeCheckFirstTry = false) {
    setQuizScore(correctCount);
    setIsLessonFinished(true);
    setIsCelebrationOpen(true);
    void recordCompletion({ isKnowledgeCheckFirstTry });
  }

  function handleContinue() {
    if (isLastStage && !hasQuiz) {
      finishLesson(null);
      return;
    }
    goToStage(stageIndex + 1);
  }

  function updateCheckpointAnswer(checkpointStageIndex: number, nextAnswer: Partial<AnswerState>) {
    setCheckpointAnswers((previousAnswers) => ({
      ...previousAnswers,
      [checkpointStageIndex]: { ...EMPTY_ANSWER, ...previousAnswers[checkpointStageIndex], ...nextAnswer },
    }));
  }

  const completedStageCount = isLessonFinished ? stageCount : stageIndex;
  const stepNavigation = (
    <StepNavigation
      canGoBack={stageIndex > 0}
      onBack={() => goToStage(stageIndex - 1)}
      continueLabel={isLastStage ? (hasQuiz ? "Quick check" : "Finish lesson") : "Continue"}
      onContinue={handleContinue}
      isContinueVisible={!isQuizStage}
      isContinueDisabled={isCheckpointStage && !isCheckpointPassed}
    />
  );

  return (
    <>
      <PlayerTopBar
        eyebrow={moduleLabel}
        title={lessonTitle}
        progress={{ completedCount: completedStageCount, totalCount: stageCount }}
        accountMenu={accountMenu}
      />

      <main
        ref={playerMainRef}
        id="main-content"
        className="grid min-h-0 flex-1 grid-cols-1 content-start overflow-y-auto lg:content-stretch lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:overflow-hidden"
      >
        <section aria-label="Lesson" className="flex flex-col lg:min-h-0 border-border bg-surface lg:border-r">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-1 flex-col gap-0 lg:min-h-0">
            <div className="border-b border-border px-4 pt-3 sm:px-6">
              <TabsList>
                <TabsTrigger value="lesson">
                  <BookOpen aria-hidden />
                  Lesson
                </TabsTrigger>
                <TabsTrigger value="key-points">
                  <ListChecks aria-hidden />
                  Key points
                </TabsTrigger>
              </TabsList>
            </div>

            <div ref={lessonPaneRef} className="flex-1 lg:min-h-0 lg:overflow-y-auto">
              <TabsContent value="lesson" forceMount className="px-4 py-6 data-[state=inactive]:hidden sm:px-6 lg:px-10 lg:py-8">
                {stages.map((stage, index) => {
                  const isCurrentStage = index === stageIndex;
                  if (stage.kind === "checkpoint") {
                    return (
                      isCurrentStage && (
                        <div key={stage.question.id} className="flex flex-col gap-5">
                          <p className="flex items-center gap-1.5 text-label text-secondary-emphasis">
                            <Target aria-hidden className="size-4" />
                            Checkpoint
                          </p>
                          <h2 ref={stageHeadingRef} tabIndex={-1} className="text-h1 text-balance text-foreground outline-none">
                            Quick check-in
                          </h2>
                          <MultipleChoiceQuestion
                            exercise={stage.question}
                            label="Answer to continue"
                            answer={checkpointAnswers[index] ?? EMPTY_ANSWER}
                            onSelect={(optionId) => updateCheckpointAnswer(index, { selectedOptionId: optionId })}
                            onCheck={() =>
                              updateCheckpointAnswer(index, {
                                checkedOptionId: checkpointAnswers[index]?.selectedOptionId ?? null,
                              })
                            }
                            onRetry={() => updateCheckpointAnswer(index, EMPTY_ANSWER)}
                          />
                        </div>
                      )
                    );
                  }
                  const stepNumber = stages.slice(0, index + 1).filter((earlierStage) => earlierStage.kind === "step").length;
                  return (
                    <div key={stage.title} hidden={!isCurrentStage} className="flex flex-col gap-5">
                      <p className="text-label text-secondary-emphasis">
                        Step {stepNumber} of {readingStepCount}
                      </p>
                      <h2
                        ref={isCurrentStage ? stageHeadingRef : undefined}
                        tabIndex={-1}
                        className="text-h1 text-balance text-foreground outline-none"
                      >
                        {stage.title}
                      </h2>
                      {stage.content}
                    </div>
                  );
                })}

                {isQuizStage && (
                  <div className="flex flex-col gap-5">
                    <p className="text-label text-secondary-emphasis">Quick check</p>
                    <h2 ref={stageHeadingRef} tabIndex={-1} className="text-h1 text-balance text-foreground outline-none">
                      What you covered
                    </h2>
                    <KeyPointList learningObjectives={learningObjectives} />
                  </div>
                )}
              </TabsContent>

              <TabsContent value="key-points" className="flex flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
                <div className="flex flex-col gap-2">
                  <h2 className="text-h2 text-foreground">Key points</h2>
                  <p className="text-body text-foreground-secondary">By the end of this lesson you can:</p>
                </div>
                <KeyPointList learningObjectives={learningObjectives} />
                <LessonContextSelect />
              </TabsContent>
            </div>
          </Tabs>

          {activeTab === "lesson" && (
            <div className="sticky bottom-0 hidden items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 sm:px-6 lg:flex">
              {stepNavigation}
            </div>
          )}
        </section>

        <section
          aria-label={isQuizStage ? "Quick check" : isCheckpointStage ? "Checkpoint" : "Practice"}
          className={cn(
            "flex-col bg-surface-secondary lg:flex lg:min-h-0 lg:overflow-y-auto",
            isCheckpointStage ? "hidden" : "flex",
          )}
        >
          <div className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            {isQuizStage ? (
              quizPhase === "intro" ? (
                <QuizIntro
                  questionCount={quizQuestions.length}
                  onStart={() => setQuizPhase("questions")}
                  onSkip={() => finishLesson(null)}
                />
              ) : (
                <div className="flex flex-col gap-4">
                  <h2 className="text-h2 text-foreground">Quick check</h2>
                  <KnowledgeCheck exercises={quizQuestions} onFinish={finishLesson} />
                </div>
              )
            ) : currentStage?.kind === "checkpoint" ? (
              <CheckpointCompanion isPassed={isCheckpointPassed} />
            ) : (
              currentStage?.practicePanel
            )}
          </div>
        </section>
      </main>

      {/* Below lg the panes stack, so the step controls sit at the bottom of the screen. */}
      <div className="flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 sm:px-6 lg:hidden">
        {stepNavigation}
      </div>

      <CelebrationDialog
        isOpen={isCelebrationOpen}
        onOpenChange={setIsCelebrationOpen}
        heading="Lesson complete!"
        completedTitle={lessonTitle}
        xpEarned={xpReward}
        highlight={quizScore === null ? undefined : `Quiz ${quizScore} / ${quizQuestions.length}`}
        nextStep={nextStep}
        completionResult={completionResult}
        accountPrompt={accountPrompt}
      />
    </>
  );
}

interface StepNavigationProps {
  canGoBack: boolean;
  onBack: () => void;
  continueLabel: string;
  onContinue: () => void;
  isContinueVisible: boolean;
  isContinueDisabled: boolean;
}

function StepNavigation({
  canGoBack,
  onBack,
  continueLabel,
  onContinue,
  isContinueVisible,
  isContinueDisabled,
}: StepNavigationProps) {
  return (
    <>
      <Button variant="ghost" onClick={onBack} disabled={!canGoBack} className={cn(!canGoBack && "invisible")}>
        <ArrowLeft aria-hidden />
        Back
      </Button>
      {isContinueVisible && (
        <Button size="lg" onClick={onContinue} disabled={isContinueDisabled} className="min-w-40">
          {continueLabel}
          <ArrowRight aria-hidden />
        </Button>
      )}
    </>
  );
}

function KeyPointList({ learningObjectives }: { learningObjectives: string[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {learningObjectives.map((learningObjective) => (
        <li key={learningObjective} className="flex items-start gap-3 text-body text-foreground-secondary">
          <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
          <span>
            <RichText text={learningObjective} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function QuizIntro({ questionCount, onStart, onSkip }: { questionCount: number; onStart: () => void; onSkip: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 py-10 text-center">
      <SpascleMascot pose="wave" title="Spascle" className="w-32" />
      <div className="flex flex-col gap-2">
        <h2 className="text-h2 text-foreground">Ready for a quick check?</h2>
        <p className="text-body text-foreground-secondary">
          {questionCount} short questions to lock in what you learned.
        </p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2">
        <Button size="lg" onClick={onStart}>
          <Sparkles aria-hidden />
          Start quiz
        </Button>
        <Button variant="ghost" onClick={onSkip}>
          Skip quiz
        </Button>
      </div>
    </div>
  );
}

/** Spascle beside a checkpoint (wide screens only): encourages, then celebrates the correct answer. */
function CheckpointCompanion({ isPassed }: { isPassed: boolean }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
      <SpascleMascot pose={isPassed ? "cheer" : "wave"} title="Spascle" className="w-32" />
      <p className="max-w-xs text-body text-foreground-secondary">
        {isPassed
          ? "Nice work. Press Continue when you're ready."
          : "One quick question about what you just read, then on to the next step."}
      </p>
    </div>
  );
}
