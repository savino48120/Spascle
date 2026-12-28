import { ROUTES } from "@/lib/constants/routes";
import type { Course } from "@/types/content";
import type { RoadmapNode, RoadmapNodeType, RoadmapSection } from "@/types/gamification";

/** XP shown on each node type (gamification_mechanics.md §1). */
export const NODE_XP_REWARD: Record<RoadmapNodeType, number> = {
  lesson: 10,
  exercise: 15,
  lab: 40,
};

/**
 * Builds roadmap node ids. The same ids are stored in the database
 * (`course_nodes.id`), so lesson pages use these to report completion.
 */
export const ROADMAP_NODE_ID = {
  lesson: (moduleSlug: string, lessonSlug: string) => `${moduleSlug}/${lessonSlug}`,
  exercise: (moduleSlug: string, lessonSlug: string) => `${moduleSlug}/${lessonSlug}/exercise`,
  lab: (moduleSlug: string) => `${moduleSlug}/lab`,
} as const;

type UnplacedNode = Omit<RoadmapNode, "state" | "isReached"> & { isPublished: boolean };

export interface RoadmapProgress {
  /** Node ids the learner has finished. */
  completedNodeIds: ReadonlySet<string>;
  /** `module/lesson` keys of lessons whose content is written. */
  publishedLessonKeys: ReadonlySet<string>;
  /** `module/lesson` keys of lessons that have an exercise. */
  exerciseLessonKeys: ReadonlySet<string>;
  /** Slugs of modules whose lab content is written. */
  publishedLabModuleSlugs: ReadonlySet<string>;
}

/**
 * Builds the Journey roadmap: each module's lessons, each followed by its
 * exercise when one exists, then the module's lab.
 *
 * Progress is linear: completed nodes stay completed, the first incomplete
 * published node is `current`, and later published nodes are `locked`.
 * Unpublished nodes are `coming-soon` wherever they are, so unwritten content
 * never becomes the next step or blocks the steps after it. An exercise is
 * published when its lesson is.
 *
 * @param course - Course outline.
 * @param progress - What the learner has done and which content exists.
 * @returns One section per module, in display order.
 */
export function buildRoadmapSections(course: Course, progress: RoadmapProgress): RoadmapSection[] {
  const { completedNodeIds, publishedLessonKeys, exerciseLessonKeys, publishedLabModuleSlugs } = progress;
  let hasPlacedCurrentNode = false;

  return [...course.modules]
    .sort((firstModule, secondModule) => firstModule.displayOrder - secondModule.displayOrder)
    .map((courseModule) => {
      const unplacedNodes: UnplacedNode[] = courseModule.lessons.flatMap((lesson) => {
        const lessonKey = ROADMAP_NODE_ID.lesson(courseModule.slug, lesson.slug);
        const isPublished = publishedLessonKeys.has(lessonKey);
        const lessonNode: UnplacedNode = {
          id: lessonKey,
          type: "lesson",
          title: lesson.title,
          href: ROUTES.lesson(courseModule.slug, lesson.slug),
          xpReward: NODE_XP_REWARD.lesson,
          isPublished,
        };
        if (!exerciseLessonKeys.has(lessonKey)) return [lessonNode];

        return [
          lessonNode,
          {
            id: ROADMAP_NODE_ID.exercise(courseModule.slug, lesson.slug),
            type: "exercise",
            title: `Exercise: ${lesson.title}`,
            href: ROUTES.exercise(courseModule.slug, lesson.slug),
            xpReward: NODE_XP_REWARD.exercise,
            isPublished,
          },
        ];
      });

      if (courseModule.hasLab) {
        unplacedNodes.push({
          id: ROADMAP_NODE_ID.lab(courseModule.slug),
          type: "lab",
          title: `Lab: ${courseModule.title}`,
          href: ROUTES.lab(courseModule.slug),
          xpReward: NODE_XP_REWARD.lab,
          isPublished: publishedLabModuleSlugs.has(courseModule.slug),
        });
      }

      const nodes: RoadmapNode[] = unplacedNodes.map(({ isPublished, ...nodeDetails }) => {
        if (completedNodeIds.has(nodeDetails.id)) return { ...nodeDetails, state: "completed", isReached: true };
        if (!isPublished) return { ...nodeDetails, state: "coming-soon", isReached: !hasPlacedCurrentNode };
        if (!hasPlacedCurrentNode) {
          hasPlacedCurrentNode = true;
          return { ...nodeDetails, state: "current", isReached: true };
        }
        return { ...nodeDetails, state: "locked", isReached: false };
      });

      return {
        moduleSlug: courseModule.slug,
        moduleTitle: courseModule.title,
        moduleDescription: courseModule.description,
        displayOrder: courseModule.displayOrder,
        nodes,
        completedNodeCount: nodes.filter((roadmapNode) => roadmapNode.state === "completed").length,
      };
    });
}

/** Whether every written step is complete (`coming-soon` steps don't count against it). */
export function hasCompletedCourse(sections: RoadmapSection[]): boolean {
  return sections.every((section) =>
    section.nodes.every((roadmapNode) => roadmapNode.state === "completed" || roadmapNode.state === "coming-soon"),
  );
}

/** The section holding the current node, or the last section when everything is done. */
export function findActiveSection(sections: RoadmapSection[]): RoadmapSection | undefined {
  return sections.find((section) => section.nodes.some((roadmapNode) => roadmapNode.state === "current")) ?? sections.at(-1);
}

export interface RoadmapPoint {
  x: number;
  y: number;
}

export interface RoadmapTrackLayout {
  width: number;
  height: number;
  points: RoadmapPoint[];
  /** SVG path `d` per gap: `trailSegments[i]` joins node `i` to node `i + 1` with a smooth curve. */
  trailSegments: string[];
}

/** Geometry of the winding track, in px. The track fits a 320px-wide screen. */
export const ROADMAP_TRACK = {
  width: 288,
  rowHeight: 120,
  amplitude: 64,
} as const;

/**
 * Positions nodes along a gentle wave so the path winds left and right, and
 * builds the SVG trail segments that connect them.
 *
 * @param nodeCount - Number of nodes in the section.
 * @returns Track size, node centres and the trail segments.
 */
export function layoutRoadmapTrack(nodeCount: number): RoadmapTrackLayout {
  const { width, rowHeight, amplitude } = ROADMAP_TRACK;
  const centreX = width / 2;

  const points = Array.from({ length: nodeCount }, (_, nodeIndex) => ({
    x: Math.round(centreX + Math.sin((nodeIndex * Math.PI) / 4) * amplitude),
    y: nodeIndex * rowHeight + rowHeight / 2,
  }));

  const trailSegments = points.slice(1).map((point, gapIndex) => {
    const previousPoint = points[gapIndex];
    const controlY = (previousPoint.y + point.y) / 2;
    return `M ${previousPoint.x} ${previousPoint.y} C ${previousPoint.x} ${controlY} ${point.x} ${controlY} ${point.x} ${point.y}`;
  });

  return { width, height: nodeCount * rowHeight, points, trailSegments };
}
