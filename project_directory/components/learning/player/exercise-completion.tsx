"use client";

import { createContext, useContext } from "react";

/** Lets the coding workspace tell the exercise player that the learner's output matched. */
export const ExerciseCompletionContext = createContext<(() => void) | null>(null);

/**
 * Returns the callback to report a solved exercise, or `null` outside the
 * exercise player (the workspace then just shows its own feedback).
 */
export function useReportExerciseSolved(): (() => void) | null {
  return useContext(ExerciseCompletionContext);
}
