import { Trophy } from "lucide-react";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { layoutRoadmapTrack, ROADMAP_TRACK } from "@/lib/gamification/roadmap";
import { cn } from "@/lib/utils";
import type { RoadmapSection } from "@/types/gamification";
import { RoadmapNode } from "./roadmap-node";

/** DOM id of the current node, targeted by the "jump to current" button. */
export const CURRENT_NODE_ELEMENT_ID = "journey-current-node";

/** Anchor id for a module section, e.g. for the module banner link. */
export function getSectionElementId(moduleSlug: string) {
  return `module-${moduleSlug}`;
}

function SectionTrack({ section }: { section: RoadmapSection }) {
  const trackLayout = layoutRoadmapTrack(section.nodes.length);
  const centreX = ROADMAP_TRACK.width / 2;
  const currentNodeIndex = section.nodes.findIndex((roadmapNode) => roadmapNode.state === "current");
  const currentPoint = trackLayout.points[currentNodeIndex];
  const isMascotOnLeft = currentPoint ? currentPoint.x >= centreX : true;

  return (
    <div className="relative mx-auto w-72" style={{ height: trackLayout.height }}>
      <svg
        aria-hidden
        className="absolute inset-0 overflow-visible"
        width={trackLayout.width}
        height={trackLayout.height}
        viewBox={`0 0 ${trackLayout.width} ${trackLayout.height}`}
        fill="none"
      >
        {trackLayout.trailSegments.map((segmentPath, gapIndex) => {
          const isTravelled = section.nodes[gapIndex + 1].state !== "locked";
          return (
            <path
              key={segmentPath}
              d={segmentPath}
              strokeWidth={isTravelled ? 10 : 8}
              strokeLinecap="round"
              strokeDasharray={isTravelled ? undefined : "2 16"}
              className={isTravelled ? "stroke-trail-complete" : "stroke-trail"}
            />
          );
        })}
      </svg>

      <ol className="relative">
        {section.nodes.map((roadmapNode, nodeIndex) => {
          const nodePoint = trackLayout.points[nodeIndex];
          const isCurrent = roadmapNode.state === "current";
          return (
            <li
              key={roadmapNode.id}
              id={isCurrent ? CURRENT_NODE_ELEMENT_ID : undefined}
              className={cn("relative flex scroll-mt-48 items-center justify-center", isCurrent && "z-10")}
              style={{ height: ROADMAP_TRACK.rowHeight }}
            >
              <div style={{ transform: `translateX(${nodePoint.x - centreX}px)` }}>
                <RoadmapNode roadmapNode={roadmapNode} nodeIndex={nodeIndex} />
              </div>
            </li>
          );
        })}
      </ol>

      {currentPoint && (
        <div
          className={cn(
            "pointer-events-none absolute w-24 animate-pop-in sm:w-32",
            isMascotOnLeft ? "-left-4 sm:-left-24" : "-right-4 sm:-right-24",
          )}
          style={{ top: currentPoint.y - 64 }}
        >
          <SpascleMascot pose="wave" title="Spascle, your lab guide, waving next to your next step" className="w-full" />
        </div>
      )}
    </div>
  );
}

/**
 * The winding Journey roadmap: a titled divider and a track of nodes for each
 * module, ending with a trophy (journey_page_ui_spec.md §4).
 */
export function JourneyRoadmap({ sections }: { sections: RoadmapSection[] }) {
  const isCourseComplete = sections.every((section) => section.completedNodeCount === section.nodes.length);

  return (
    <div className="flex flex-col gap-8 pb-12">
      {sections.map((section) => (
        <section key={section.moduleSlug} id={getSectionElementId(section.moduleSlug)} aria-labelledby={`${section.moduleSlug}-heading`} className="scroll-mt-40">
          <div className="mb-8 flex items-center gap-4">
            <span aria-hidden className="h-0.5 flex-1 bg-divider" />
            <h2 id={`${section.moduleSlug}-heading`} className="text-center text-h4 text-foreground-muted">
              <span className="sr-only">Module {section.displayOrder}: </span>
              {section.moduleTitle}
            </h2>
            <span aria-hidden className="h-0.5 flex-1 bg-divider" />
          </div>
          <SectionTrack section={section} />
        </section>
      ))}

      <div className="flex flex-col items-center gap-3 text-center">
        <span
          className={cn(
            "grid size-20 place-items-center rounded-2xl",
            isCourseComplete
              ? "bg-secondary text-on-secondary shadow-badge-gold"
              : "bg-node-locked text-node-locked-foreground shadow-node-locked",
          )}
        >
          <Trophy aria-hidden className="size-10" />
        </span>
        <p className="text-body-sm font-semibold text-foreground-secondary">
          {isCourseComplete ? "Course complete! You earned the trophy." : "Finish the course to earn the trophy"}
        </p>
      </div>
    </div>
  );
}
