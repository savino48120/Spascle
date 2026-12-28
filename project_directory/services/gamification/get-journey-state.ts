import "server-only";
import { createStarterStats, STARTER_DAILY_QUESTS, STARTER_LEAGUE_STANDING } from "@/data/gamification/starter-learner";
import { PYTHON_COURSE } from "@/data/python-course";
import { getExerciseLessonKeys, getPublishedLabModuleSlugs, getPublishedLessonKeys } from "@/lib/course";
import { buildRoadmapSections } from "@/lib/gamification/roadmap";
import { getDailyQuests } from "@/services/gamification/get-daily-quests";
import { getLearnerStats } from "@/services/gamification/get-learner-stats";
import { getCurrentProfile } from "@/services/profile/get-current-profile";
import { getCompletedNodeIds } from "@/services/progress/get-completed-node-ids";
import type { JourneyState } from "@/types/gamification";

/**
 * Loads everything the Journey page shows for the current visitor.
 *
 * Signed-in learners get their profile name, saved roadmap progress (M3b)
 * XP, crystals and streak (M4) and today's quests (M5); the league is still
 * a starter value until M7. The `JourneyState` shape stays the same, so the UI doesn't change.
 *
 * @returns The visitor's stats, roadmap, daily quests and league standing.
 */
export async function getJourneyState(): Promise<JourneyState> {
  const [learnerProfile, completedNodeIds] = await Promise.all([getCurrentProfile(), getCompletedNodeIds()]);
  const [stats, dailyQuests] = learnerProfile
    ? await Promise.all([getLearnerStats(learnerProfile), getDailyQuests()])
    : [createStarterStats("Guest"), null];

  return {
    courseTitle: PYTHON_COURSE.title,
    isGuest: !learnerProfile,
    stats,
    sections: buildRoadmapSections(PYTHON_COURSE, {
      completedNodeIds: new Set(completedNodeIds),
      publishedLessonKeys: new Set(getPublishedLessonKeys()),
      exerciseLessonKeys: new Set(getExerciseLessonKeys()),
      publishedLabModuleSlugs: new Set(getPublishedLabModuleSlugs()),
    }),
    dailyQuests: dailyQuests ?? [...STARTER_DAILY_QUESTS],
    league: STARTER_LEAGUE_STANDING,
  };
}
