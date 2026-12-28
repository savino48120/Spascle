import "server-only";
import { createStarterStats, STARTER_DAILY_QUESTS, STARTER_LEAGUE_STANDING } from "@/data/gamification/starter-learner";
import { PYTHON_COURSE } from "@/data/python-course";
import { getExerciseLessonKeys, getPublishedLabModuleSlugs, getPublishedLessonKeys } from "@/lib/course";
import { buildRoadmapSections } from "@/lib/gamification/roadmap";
import { getCurrentProfile } from "@/services/profile/get-current-profile";
import { getCompletedNodeIds } from "@/services/progress/get-completed-node-ids";
import type { JourneyState } from "@/types/gamification";

/**
 * Loads everything the Journey page shows for the current visitor.
 *
 * Signed-in learners get their profile name and saved roadmap progress (M3b);
 * stats and quests are still the starter values until M4 and M5 read them
 * from Supabase. The `JourneyState` shape stays the same, so the UI doesn't change.
 *
 * @returns The visitor's stats, roadmap, daily quests and league standing.
 */
export async function getJourneyState(): Promise<JourneyState> {
  const [learnerProfile, completedNodeIds] = await Promise.all([getCurrentProfile(), getCompletedNodeIds()]);

  return {
    courseTitle: PYTHON_COURSE.title,
    isGuest: !learnerProfile,
    stats: createStarterStats(learnerProfile?.displayName ?? "Guest"),
    sections: buildRoadmapSections(PYTHON_COURSE, {
      completedNodeIds: new Set(completedNodeIds),
      publishedLessonKeys: new Set(getPublishedLessonKeys()),
      exerciseLessonKeys: new Set(getExerciseLessonKeys()),
      publishedLabModuleSlugs: new Set(getPublishedLabModuleSlugs()),
    }),
    dailyQuests: [...STARTER_DAILY_QUESTS],
    league: STARTER_LEAGUE_STANDING,
  };
}
