import { ROUTES } from "@/lib/constants/routes";
import type { Course } from "@/types/content";
import type { RoadmapNode, RoadmapNodeType, RoadmapSection } from "@/types/gamification";

/** XP shown on each node type (gamification_mechanics.md §1). */
export const NODE_XP_REWARD: Record<RoadmapNodeType, number> = {
  lesson: 10,
  exercise: 15,
  lab: 40,
};

type UnplacedNode = Omit<RoadmapNode, "state">;

/**
 * Builds the Journey roadmap: each module's lessons, each followed by its
 * exercise when one exists, then the module's lab.
 *
 * Progress is linear: completed nodes stay completed, the first incomplete
 * node is `current`, and everything after it is `locked`.
 *
 * @param course - Course outline.
 * @param completedNodeIds - Node ids the learner has finished.
 * @param exerciseLessonKeys - `module/lesson` keys of lessons that have an exercise.
 * @returns One section per module, in display order.
 */
export function buildRoadmapSections(
  course: Course,
  completedNodeIds: ReadonlySet<string>,
  exerciseLessonKeys: ReadonlySet<string>,
): RoadmapSection[] {
  let hasPlacedCurrentNode = false;

  return [...course.modules]
    .sort((firstModule, secondModule) => firstModule.displayOrder - secondModule.displayOrder)
    .map((courseModule) => {
      const unplacedNodes: UnplacedNode[] = courseModule.lessons.flatMap((lesson) => {
        const lessonKey = `${courseModule.slug}/${lesson.slug}`;
        const lessonNode: UnplacedNode = {
          id: lessonKey,
          type: "lesson",
          title: lesson.title,
          href: ROUTES.lesson(courseModule.slug, lesson.slug),
          xpReward: NODE_XP_REWARD.lesson,
        };
        if (!exerciseLessonKeys.has(lessonKey)) return [lessonNode];

        return [
          lessonNode,
          {
            id: `${lessonKey}/exercise`,
            type: "exercise",
            title: `Exercise: ${lesson.title}`,
            href: ROUTES.exercise(courseModule.slug, lesson.slug),
            xpReward: NODE_XP_REWARD.exercise,
          },
        ];
      });

      if (courseModule.hasLab) {
        unplacedNodes.push({
          id: `${courseModule.slug}/lab`,
          type: "lab",
          title: `Lab: ${courseModule.title}`,
          href: ROUTES.lab(courseModule.slug),
          xpReward: NODE_XP_REWARD.lab,
        });
      }

      const nodes: RoadmapNode[] = unplacedNodes.map((unplacedNode) => {
        if (completedNodeIds.has(unplacedNode.id)) return { ...unplacedNode, state: "completed" };
        if (!hasPlacedCurrentNode) {
          hasPlacedCurrentNode = true;
          return { ...unplacedNode, state: "current" };
        }
        return { ...unplacedNode, state: "locked" };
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
