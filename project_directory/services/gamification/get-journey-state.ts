import {
  DEMO_COMPLETED_NODE_IDS,
  DEMO_DAILY_QUESTS,
  DEMO_LEAGUE_STANDING,
  DEMO_LEARNER_STATS,
} from "@/data/gamification/demo-learner";
import { PYTHON_COURSE } from "@/data/python-course";
import { getExerciseLessonKeys } from "@/lib/course";
import { buildRoadmapSections } from "@/lib/gamification/roadmap";
import type { JourneyState } from "@/types/gamification";

/**
 * Loads everything the Journey page shows for the current learner.
 *
 * Phase 1: returns the demo learner. Phase 3 reads the signed-in learner's
 * progress from Supabase and returns the same `JourneyState` shape.
 *
 * @returns The learner's stats, roadmap, daily quests and league standing.
 */
export async function getJourneyState(): Promise<JourneyState> {
  return {
    courseTitle: PYTHON_COURSE.title,
    stats: DEMO_LEARNER_STATS,
    sections: buildRoadmapSections(
      PYTHON_COURSE,
      new Set(DEMO_COMPLETED_NODE_IDS),
      new Set(getExerciseLessonKeys()),
    ),
    dailyQuests: DEMO_DAILY_QUESTS,
    league: DEMO_LEAGUE_STANDING,
  };
}
