import type {
  CodeSample,
  ContextExampleVariant,
  ContextVariants,
  LessonBlock,
  LessonCheckpoint,
} from "@/types/lesson";

/** Code a step offers in the player's "Try it" panel. */
export type StepPractice =
  | { kind: "code"; label: string; codeSample: CodeSample }
  | { kind: "contextExample"; label: string; variants: ContextVariants<ContextExampleVariant> };

export interface LessonStep {
  title: string;
  /** The step's blocks, without its heading (the player shows the title itself). */
  blocks: LessonBlock[];
  practice: StepPractice | null;
}

/** One stage of the lesson player, in order: a reading step or a checkpoint question. */
export type LessonStage = { kind: "step"; step: LessonStep } | { kind: "checkpoint"; checkpoint: LessonCheckpoint };

/**
 * Pacing rules for lesson content (decision D11). A step is reading-heavy when
 * it has no runnable code or at least `longStepWordCount` words of prose; two
 * reading-heavy steps in a row must be followed by a checkpoint (except after
 * the final step, which leads straight into the quick check).
 */
export const LESSON_STEP_RULES = {
  longStepWordCount: 100,
  maxReadingHeavyStepsInARow: 2,
} as const;

const UNTITLED_STEP_TITLE = "Getting started";

function findPractice(stepTitle: string, blocks: LessonBlock[]): StepPractice | null {
  for (const block of blocks) {
    if (block.type === "code" && block.isTryable !== false) {
      return { kind: "code", label: block.title ?? stepTitle, codeSample: block };
    }
    if (block.type === "contextExample") return { kind: "contextExample", label: block.title, variants: block.variants };
  }
  return null;
}

/**
 * Splits a lesson into short steps for the lesson player (decision D9): a new
 * step starts at every `heading` block. Each step offers its first runnable
 * code sample for the "Try it" panel.
 *
 * @param blocks - The lesson's blocks in order.
 * @returns At least one step when there are blocks; none for an empty lesson.
 *
 * @example
 * splitLessonIntoSteps([{ type: "heading", text: "Variables" }, { type: "paragraph", text: "…" }]);
 * // [{ title: "Variables", blocks: [{ type: "paragraph", … }], practice: null }]
 */
export function splitLessonIntoSteps(blocks: readonly LessonBlock[]): LessonStep[] {
  const groupedSteps: { title: string; blocks: LessonBlock[] }[] = [];

  for (const block of blocks) {
    if (block.type === "heading") {
      groupedSteps.push({ title: block.text, blocks: [] });
      continue;
    }
    if (groupedSteps.length === 0) groupedSteps.push({ title: UNTITLED_STEP_TITLE, blocks: [] });
    groupedSteps[groupedSteps.length - 1].blocks.push(block);
  }

  return groupedSteps
    .filter((groupedStep) => groupedStep.blocks.length > 0)
    .map((groupedStep) => ({ ...groupedStep, practice: findPractice(groupedStep.title, groupedStep.blocks) }));
}

function getBlockProse(block: LessonBlock): string {
  switch (block.type) {
    case "paragraph":
    case "explanation":
    case "subheading":
    case "callout":
      return block.text;
    case "list":
      return block.items.join(" ");
    case "table":
      return block.rows.flat().join(" ");
    case "contextExample": {
      const firstVariant = Object.values(block.variants)[0];
      return `${firstVariant?.intro ?? ""} ${firstVariant?.explanation ?? ""}`;
    }
    default:
      return "";
  }
}

/**
 * Counts the words a learner reads in a step (code is not counted).
 *
 * @param step - A step from `splitLessonIntoSteps`.
 * @returns The number of prose words.
 */
export function countStepWords(step: LessonStep): number {
  return step.blocks
    .map(getBlockProse)
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * Whether a step is mostly reading: no runnable code, or long prose.
 *
 * @param step - A step from `splitLessonIntoSteps`.
 */
export function isReadingHeavyStep(step: LessonStep): boolean {
  return step.practice === null || countStepWords(step) >= LESSON_STEP_RULES.longStepWordCount;
}

/**
 * Puts each checkpoint after the step it names, giving the order the player
 * shows. Checkpoints naming a step that doesn't exist are dropped (the content
 * tests catch these).
 *
 * @param steps - Steps from `splitLessonIntoSteps`.
 * @param checkpoints - The lesson's checkpoints, if any.
 * @returns Steps and checkpoints in display order.
 */
export function buildLessonStages(steps: readonly LessonStep[], checkpoints: readonly LessonCheckpoint[] = []): LessonStage[] {
  return steps.flatMap((step): LessonStage[] => [
    { kind: "step", step },
    ...checkpoints
      .filter((checkpoint) => checkpoint.afterStep === step.title)
      .map((checkpoint): LessonStage => ({ kind: "checkpoint", checkpoint })),
  ]);
}

/**
 * Lists the steps that break the pacing rule: the second of two reading-heavy
 * steps in a row with no checkpoint after it. Used by the content tests.
 *
 * @param stages - Output of `buildLessonStages`.
 * @returns Titles of steps that need a checkpoint after them.
 */
export function findStepsNeedingCheckpoint(stages: readonly LessonStage[]): string[] {
  const lastStepIndex = stages.findLastIndex((stage) => stage.kind === "step");
  const stepTitlesNeedingCheckpoint: string[] = [];
  let readingHeavyRun = 0;

  stages.forEach((stage, stageIndex) => {
    if (stage.kind === "checkpoint") {
      readingHeavyRun = 0;
      return;
    }
    readingHeavyRun = isReadingHeavyStep(stage.step) ? readingHeavyRun + 1 : 0;
    const isFollowedByCheckpoint = stages[stageIndex + 1]?.kind === "checkpoint";
    if (readingHeavyRun >= LESSON_STEP_RULES.maxReadingHeavyStepsInARow && stageIndex !== lastStepIndex && !isFollowedByCheckpoint) {
      stepTitlesNeedingCheckpoint.push(stage.step.title);
      readingHeavyRun = 0;
    }
  });

  return stepTitlesNeedingCheckpoint;
}
