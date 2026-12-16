"use client";

import { cva } from "class-variance-authority";
import { BookOpen, Check, Code, FlaskConical, Hourglass, Lock, Star, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { RoadmapNode as RoadmapNodeData, RoadmapNodeState, RoadmapNodeType } from "@/types/gamification";

const coinVariants = cva(
  [
    "relative grid size-16 place-items-center rounded-full sm:size-18",
    "transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-1.5 active:shadow-none",
    "focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring",
    "[&_svg]:size-7 sm:[&_svg]:size-8",
  ],
  {
    variants: {
      state: {
        completed: "bg-node-complete text-white shadow-node-complete",
        current: "bg-node-current text-white shadow-node-current",
        available: "border-4 border-node-current bg-surface text-primary-emphasis shadow-node-current",
        locked: "bg-node-locked text-node-locked-foreground shadow-node-locked",
        "coming-soon": "border-4 border-dashed border-node-locked-shadow bg-surface text-node-locked-foreground",
      },
    },
  },
);

const NODE_TYPE_META: Record<RoadmapNodeType, { label: string; Icon: LucideIcon }> = {
  lesson: { label: "Lesson", Icon: BookOpen },
  exercise: { label: "Exercise", Icon: Code },
  lab: { label: "Lab", Icon: FlaskConical },
};

const STATE_LABEL: Record<RoadmapNodeState, string> = {
  completed: "completed",
  current: "up next",
  available: "available",
  locked: "locked",
  "coming-soon": "coming soon",
};

/** Icon on the coin: the state wins over the step type. */
function CoinIcon({ roadmapNode }: { roadmapNode: RoadmapNodeData }) {
  const iconProps = { "aria-hidden": true, strokeWidth: 3 } as const;
  if (roadmapNode.state === "completed") return <Check {...iconProps} />;
  if (roadmapNode.state === "locked") return <Lock {...iconProps} />;
  if (roadmapNode.state === "coming-soon") return <Hourglass {...iconProps} />;
  if (roadmapNode.state === "current" && roadmapNode.type === "lesson") return <Star {...iconProps} />;

  const { Icon: TypeIcon } = NODE_TYPE_META[roadmapNode.type];
  return <TypeIcon {...iconProps} />;
}

interface RoadmapNodeProps {
  roadmapNode: RoadmapNodeData;
  /** Position within its section, used to stagger the pop-in animation. */
  nodeIndex: number;
}

/**
 * One "coin" on the Journey roadmap. Opens a popover with the step's details
 * and a Start/Review link; locked and coming-soon steps explain why they
 * can't be started instead.
 */
export function RoadmapNode({ roadmapNode, nodeIndex }: RoadmapNodeProps) {
  const { label: typeLabel } = NODE_TYPE_META[roadmapNode.type];
  const isCurrent = roadmapNode.state === "current";

  return (
    <div className="relative animate-pop-in" style={{ animationDelay: `${nodeIndex * 45}ms` }}>
      {isCurrent && (
        <>
          <span aria-hidden className="absolute inset-0 animate-pulse-ring rounded-full bg-node-current" />
          <span
            aria-hidden
            className="absolute -top-12 left-1/2 -translate-x-1/2 animate-bounce-soft rounded-lg border-2 border-border bg-surface px-3 py-1 text-label font-bold tracking-wider whitespace-nowrap text-primary-emphasis uppercase shadow-sm"
          >
            Start
            <span className="absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-border bg-surface" />
          </span>
        </>
      )}

      <Popover>
        <PopoverTrigger
          aria-label={`${roadmapNode.title}, ${typeLabel.toLowerCase()}, ${STATE_LABEL[roadmapNode.state]}`}
          className={coinVariants({ state: roadmapNode.state })}
        >
          <CoinIcon roadmapNode={roadmapNode} />
        </PopoverTrigger>

        <PopoverContent
          side="bottom"
          className={cn(isCurrent && "border-node-current", roadmapNode.state === "completed" && "border-node-complete")}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label font-semibold tracking-wide text-foreground-secondary uppercase">{typeLabel}</span>
              <span className="flex items-center gap-1 rounded-full bg-secondary-subtle px-2 py-0.5 text-caption font-bold text-secondary-emphasis">
                <Zap aria-hidden className="size-3.5 fill-current" />+{roadmapNode.xpReward} XP
              </span>
            </div>
            <p className="text-h4 text-foreground">{roadmapNode.title}</p>

            {roadmapNode.state === "locked" ? (
              <>
                <p className="text-body-sm text-foreground-secondary">Finish the steps before this one to unlock it.</p>
                <Button disabled className="w-full">
                  <Lock aria-hidden />
                  Locked
                </Button>
              </>
            ) : roadmapNode.state === "coming-soon" ? (
              <>
                <p className="text-body-sm text-foreground-secondary">
                  This step is still being written. Carry on with the next one; it won&apos;t hold you back.
                </p>
                <Button disabled className="w-full">
                  <Hourglass aria-hidden />
                  Coming soon
                </Button>
              </>
            ) : (
              <Button asChild variant={roadmapNode.state === "completed" ? "secondary" : "primary"} className="w-full">
                <Link href={roadmapNode.href}>
                  {roadmapNode.state === "completed" ? "Review" : `Start ${typeLabel.toLowerCase()}`}
                </Link>
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
