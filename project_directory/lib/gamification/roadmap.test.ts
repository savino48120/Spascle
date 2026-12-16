import { describe, expect, it } from "vitest";
import type { Course } from "@/types/content";
import type { RoadmapProgress } from "./roadmap";
import { buildRoadmapSections, findActiveSection, hasCompletedCourse, layoutRoadmapTrack, ROADMAP_TRACK } from "./roadmap";

const TEST_COURSE: Course = {
  slug: "python",
  title: "Test course",
  subjectArea: "science",
  programmingLanguage: "python",
  defaultContext: "materials-science",
  difficultyLevel: "beginner",
  learningObjectives: [],
  modules: [
    {
      slug: "basics",
      title: "Basics",
      displayOrder: 2,
      hasLab: true,
      lessons: [
        { slug: "variables", title: "Variables", lessonType: "concept", displayOrder: 1 },
        { slug: "operators", title: "Operators", lessonType: "concept", displayOrder: 2 },
      ],
    },
    {
      slug: "intro",
      title: "Intro",
      displayOrder: 1,
      hasLab: false,
      lessons: [{ slug: "hello", title: "Hello", lessonType: "concept", displayOrder: 1 }],
    },
  ],
};

const ALL_LESSON_KEYS = ["intro/hello", "basics/variables", "basics/operators"];

function buildProgress(overrides: Partial<RoadmapProgress> = {}): RoadmapProgress {
  return {
    completedNodeIds: new Set(),
    publishedLessonKeys: new Set(ALL_LESSON_KEYS),
    exerciseLessonKeys: new Set(["basics/variables"]),
    publishedLabModuleSlugs: new Set(["basics"]),
    ...overrides,
  };
}

function nodeStates(progress: RoadmapProgress) {
  return buildRoadmapSections(TEST_COURSE, progress).flatMap((section) =>
    section.nodes.map((roadmapNode) => [roadmapNode.id, roadmapNode.state, roadmapNode.isReached]),
  );
}

describe("buildRoadmapSections", () => {
  it("orders modules by displayOrder and places exercises after their lesson and the lab last", () => {
    const sections = buildRoadmapSections(TEST_COURSE, buildProgress());
    expect(sections.map((section) => section.moduleSlug)).toEqual(["intro", "basics"]);
    expect(sections[1].nodes.map((roadmapNode) => [roadmapNode.id, roadmapNode.type])).toEqual([
      ["basics/variables", "lesson"],
      ["basics/variables/exercise", "exercise"],
      ["basics/operators", "lesson"],
      ["basics/lab", "lab"],
    ]);
  });

  it("links each node to its page and sets its XP reward", () => {
    const [, basics] = buildRoadmapSections(TEST_COURSE, buildProgress());
    expect(basics.nodes.map(({ href, xpReward }) => [href, xpReward])).toEqual([
      ["/learn/python/basics/variables", 10],
      ["/learn/python/basics/variables/exercise", 15],
      ["/learn/python/basics/operators", 10],
      ["/learn/python/basics/lab", 40],
    ]);
  });

  it("makes the first step current and locks the rest for a new learner", () => {
    expect(nodeStates(buildProgress())).toEqual([
      ["intro/hello", "current", true],
      ["basics/variables", "locked", false],
      ["basics/variables/exercise", "locked", false],
      ["basics/operators", "locked", false],
      ["basics/lab", "locked", false],
    ]);
  });

  it("makes the first incomplete step current and counts completed steps per section", () => {
    const sections = buildRoadmapSections(
      TEST_COURSE,
      buildProgress({ completedNodeIds: new Set(["intro/hello", "basics/variables"]) }),
    );
    expect(sections[1].nodes.map((roadmapNode) => roadmapNode.state)).toEqual(["completed", "current", "locked", "locked"]);
    expect(sections.map((section) => section.completedNodeCount)).toEqual([1, 1]);
  });

  it("marks unwritten steps as coming soon, never current, and doesn't let them block later steps", () => {
    const progress = buildProgress({
      completedNodeIds: new Set(["intro/hello", "basics/variables", "basics/variables/exercise"]),
      publishedLessonKeys: new Set(["intro/hello", "basics/variables"]),
    });
    expect(nodeStates(progress)).toEqual([
      ["intro/hello", "completed", true],
      ["basics/variables", "completed", true],
      ["basics/variables/exercise", "completed", true],
      ["basics/operators", "coming-soon", true],
      ["basics/lab", "current", true],
    ]);
  });

  it("treats an exercise as unwritten when its lesson is", () => {
    const progress = buildProgress({ publishedLessonKeys: new Set(["intro/hello", "basics/operators"]) });
    expect(nodeStates(progress).slice(1, 3)).toEqual([
      ["basics/variables", "coming-soon", false],
      ["basics/variables/exercise", "coming-soon", false],
    ]);
  });

  it("marks an unwritten lab as coming soon", () => {
    const states = nodeStates(buildProgress({ publishedLabModuleSlugs: new Set() }));
    expect(states.at(-1)).toEqual(["basics/lab", "coming-soon", false]);
  });

  it("keeps a completed step completed even if it is no longer published", () => {
    const progress = buildProgress({ completedNodeIds: new Set(["intro/hello"]), publishedLessonKeys: new Set() });
    expect(nodeStates(progress)[0]).toEqual(["intro/hello", "completed", true]);
  });
});

describe("hasCompletedCourse and findActiveSection", () => {
  it("finds the section with the current step", () => {
    const sections = buildRoadmapSections(TEST_COURSE, buildProgress({ completedNodeIds: new Set(["intro/hello"]) }));
    expect(findActiveSection(sections)?.moduleSlug).toBe("basics");
    expect(hasCompletedCourse(sections)).toBe(false);
  });

  it("counts the course as complete when every written step is done", () => {
    const sections = buildRoadmapSections(
      TEST_COURSE,
      buildProgress({
        completedNodeIds: new Set([...ALL_LESSON_KEYS, "basics/variables/exercise"]),
        publishedLabModuleSlugs: new Set(),
      }),
    );
    expect(hasCompletedCourse(sections)).toBe(true);
    expect(findActiveSection(sections)?.moduleSlug).toBe("basics");
  });
});

describe("layoutRoadmapTrack", () => {
  it("places one point per node inside the track and one trail segment per gap", () => {
    const trackLayout = layoutRoadmapTrack(5);
    expect(trackLayout.points).toHaveLength(5);
    expect(trackLayout.trailSegments).toHaveLength(4);
    expect(trackLayout.height).toBe(5 * ROADMAP_TRACK.rowHeight);
    for (const { x } of trackLayout.points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(ROADMAP_TRACK.width);
    }
  });

  it("handles an empty section", () => {
    expect(layoutRoadmapTrack(0)).toMatchObject({ height: 0, points: [], trailSegments: [] });
  });
});
