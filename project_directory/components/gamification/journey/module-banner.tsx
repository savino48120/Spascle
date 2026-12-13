import { NotebookText } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";
import type { RoadmapSection } from "@/types/gamification";

interface ModuleBannerProps {
  section: RoadmapSection;
  moduleCount: number;
  className?: string;
}

/**
 * Banner for the module the learner is working on: module number, title,
 * one progress segment per step, and a link to the course outline.
 */
export function ModuleBanner({ section, moduleCount, className }: ModuleBannerProps) {
  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl bg-node-current p-4 text-white shadow-banner sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-label font-bold tracking-wider text-white/80 uppercase">
            Module {section.displayOrder} of {moduleCount}
          </p>
          <h1 className="text-h3 text-balance text-white">{section.moduleTitle}</h1>
        </div>
        <Link
          href={ROUTES.python}
          className="flex shrink-0 items-center gap-2 rounded-xl border-2 border-white/40 px-3 py-2 text-label font-bold tracking-wide uppercase transition-colors hover:bg-white/15 focus-visible:outline-white"
        >
          <NotebookText aria-hidden className="size-5" />
          <span className="hidden sm:inline">Course outline</span>
          <span className="sr-only sm:hidden">Course outline</span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <ol aria-label={`${section.completedNodeCount} of ${section.nodes.length} steps complete`} className="flex flex-1 gap-1">
          {section.nodes.map((roadmapNode) => (
            <li
              key={roadmapNode.id}
              className={cn(
                "h-2 flex-1 rounded-full",
                roadmapNode.state === "completed" && "bg-white",
                roadmapNode.state === "current" && "bg-secondary",
                roadmapNode.state !== "completed" && roadmapNode.state !== "current" && "bg-white/25",
              )}
            />
          ))}
        </ol>
        <span aria-hidden className="text-label font-bold text-white/90">
          {section.completedNodeCount}/{section.nodes.length}
        </span>
      </div>
    </div>
  );
}
