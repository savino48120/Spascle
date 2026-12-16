import { describe, expect, it } from "vitest";
import { ALL_LESSON_CONTENT } from "@/data/lessons";
import type { LessonBlock } from "@/types/lesson";
import { buildLessonStages, findStepsNeedingCheckpoint, isReadingHeavyStep, splitLessonIntoSteps } from "./lesson-steps";

describe("splitLessonIntoSteps", () => {
  it("starts a step at each heading and drops the heading from the blocks", () => {
    const blocks: LessonBlock[] = [
      { type: "heading", text: "Variables" },
      { type: "paragraph", text: "A name for a value." },
      { type: "heading", text: "Types" },
      { type: "paragraph", text: "Integers and floats." },
      { type: "list", items: ["int", "float"] },
    ];
    const steps = splitLessonIntoSteps(blocks);
    expect(steps.map((step) => [step.title, step.blocks.length])).toEqual([
      ["Variables", 1],
      ["Types", 2],
    ]);
  });

  it("groups blocks before the first heading into a starter step and skips empty steps", () => {
    const steps = splitLessonIntoSteps([
      { type: "paragraph", text: "Welcome." },
      { type: "heading", text: "Empty section" },
      { type: "heading", text: "Real section" },
      { type: "paragraph", text: "Content." },
    ]);
    expect(steps.map((step) => step.title)).toEqual(["Getting started", "Real section"]);
  });

  it("offers the first runnable code sample as practice", () => {
    const [step] = splitLessonIntoSteps([
      { type: "heading", text: "Printing" },
      { type: "code", code: "print('static')", isTryable: false },
      { type: "code", title: "hello.py", code: "print('hi')" },
      { type: "code", code: "print('second')" },
    ]);
    expect(step.practice).toEqual({ kind: "code", label: "hello.py", codeSample: expect.objectContaining({ code: "print('hi')" }) });
  });

  it("uses a context example when it comes first, and no practice when there is no code", () => {
    const variants = { "materials-science": { intro: "Density", code: "print(2.7)" } };
    const [withExample, withoutCode] = splitLessonIntoSteps([
      { type: "heading", text: "Example" },
      { type: "contextExample", title: "In your field", variants },
      { type: "heading", text: "Theory" },
      { type: "paragraph", text: "No code here." },
    ]);
    expect(withExample.practice).toEqual({ kind: "contextExample", label: "In your field", variants });
    expect(withoutCode.practice).toBeNull();
  });

  it("gives every published lesson between 2 and 10 steps, each with content", () => {
    for (const lessonContent of ALL_LESSON_CONTENT) {
      const steps = splitLessonIntoSteps(lessonContent.blocks);
      expect(steps.length, lessonContent.lessonSlug).toBeGreaterThanOrEqual(2);
      expect(steps.length, lessonContent.lessonSlug).toBeLessThanOrEqual(10);
      expect(steps.every((step) => step.blocks.length > 0)).toBe(true);
    }
  });
});

const PARAGRAPH = (wordCount: number): LessonBlock => ({ type: "paragraph", text: Array(wordCount).fill("word").join(" ") });
const TRYABLE_CODE: LessonBlock = { type: "code", code: "print(1)" };

describe("lesson pacing (checkpoints)", () => {
  it("treats steps without code, or with long prose, as reading-heavy", () => {
    const [textOnly, shortWithCode, longWithCode] = splitLessonIntoSteps([
      { type: "heading", text: "A" },
      PARAGRAPH(20),
      { type: "heading", text: "B" },
      PARAGRAPH(20),
      TRYABLE_CODE,
      { type: "heading", text: "C" },
      PARAGRAPH(120),
      TRYABLE_CODE,
    ]);
    expect([isReadingHeavyStep(textOnly), isReadingHeavyStep(shortWithCode), isReadingHeavyStep(longWithCode)]).toEqual([
      true,
      false,
      true,
    ]);
  });

  it("places checkpoints after the step they name", () => {
    const steps = splitLessonIntoSteps([
      { type: "heading", text: "A" },
      PARAGRAPH(5),
      { type: "heading", text: "B" },
      PARAGRAPH(5),
    ]);
    const question = { id: "q", question: "?", options: [], correctOptionId: "a", explanation: "" };
    const stages = buildLessonStages(steps, [{ afterStep: "A", question }]);
    expect(stages.map((stage) => (stage.kind === "step" ? stage.step.title : "checkpoint"))).toEqual(["A", "checkpoint", "B"]);
  });

  it("asks for a checkpoint after two reading-heavy steps, except at the end", () => {
    const blocks: LessonBlock[] = ["A", "B", "C", "D", "E"].flatMap((title): LessonBlock[] => [
      { type: "heading", text: title },
      PARAGRAPH(10),
    ]);
    const steps = splitLessonIntoSteps(blocks);
    expect(findStepsNeedingCheckpoint(buildLessonStages(steps))).toEqual(["B", "D"]);

    const question = { id: "q", question: "?", options: [], correctOptionId: "a", explanation: "" };
    const pacedStages = buildLessonStages(steps, [
      { afterStep: "B", question },
      { afterStep: "D", question },
    ]);
    expect(findStepsNeedingCheckpoint(pacedStages)).toEqual([]);
  });

  describe.each(ALL_LESSON_CONTENT.map((lessonContent) => [lessonContent.lessonSlug, lessonContent] as const))(
    "%s",
    (_lessonSlug, lessonContent) => {
      const steps = splitLessonIntoSteps(lessonContent.blocks);
      const checkpoints = lessonContent.checkpoints ?? [];

      it("never has two reading-heavy steps in a row without a checkpoint", () => {
        expect(findStepsNeedingCheckpoint(buildLessonStages(steps, checkpoints))).toEqual([]);
      });

      it("has checkpoints that follow a real, non-final step and a valid answer", () => {
        const stepTitles = steps.map((step) => step.title);
        for (const checkpoint of checkpoints) {
          expect(stepTitles.slice(0, -1)).toContain(checkpoint.afterStep);
          expect(checkpoint.question.options.map((option) => option.id)).toContain(checkpoint.question.correctOptionId);
        }
      });
    },
  );

  it("uses unique question ids across checkpoints and quizzes", () => {
    const questionIds = ALL_LESSON_CONTENT.flatMap((lessonContent) => [
      ...lessonContent.exercises.map((exercise) => exercise.id),
      ...(lessonContent.checkpoints ?? []).map((checkpoint) => checkpoint.question.id),
    ]);
    expect(new Set(questionIds).size).toBe(questionIds.length);
  });
});
