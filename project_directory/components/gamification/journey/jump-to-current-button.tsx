"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type CurrentNodePosition = "visible" | "above" | "below";

/**
 * Floating button that scrolls the current roadmap node into view. Hidden
 * while that node is on screen; the arrow points towards it.
 *
 * @param targetElementId - DOM id of the current node.
 */
export function JumpToCurrentButton({ targetElementId }: { targetElementId: string }) {
  const [currentNodePosition, setCurrentNodePosition] = useState<CurrentNodePosition>("visible");

  useEffect(() => {
    const targetElement = document.getElementById(targetElementId);
    if (!targetElement) return;

    const intersectionObserver = new IntersectionObserver(([observedEntry]) => {
      if (observedEntry.isIntersecting) setCurrentNodePosition("visible");
      else setCurrentNodePosition(observedEntry.boundingClientRect.top < 0 ? "above" : "below");
    });
    intersectionObserver.observe(targetElement);
    return () => intersectionObserver.disconnect();
  }, [targetElementId]);

  function scrollToCurrentNode() {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targetElement = document.getElementById(targetElementId);
    targetElement?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
    targetElement?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }

  const ArrowIcon = currentNodePosition === "above" ? ArrowUp : ArrowDown;
  const isHidden = currentNodePosition === "visible";

  return (
    <div className="pointer-events-none sticky bottom-24 flex justify-end lg:bottom-8">
      <button
        type="button"
        onClick={scrollToCurrentNode}
        aria-label="Jump to your next step"
        tabIndex={isHidden ? -1 : 0}
        aria-hidden={isHidden}
        className={cn(
          "grid size-12 place-items-center rounded-2xl border-2 border-border bg-surface text-info-emphasis shadow-md transition-all duration-200 hover:bg-surface-secondary",
          isHidden ? "translate-y-4 opacity-0" : "pointer-events-auto translate-y-0 opacity-100",
        )}
      >
        <ArrowIcon aria-hidden className="size-6" strokeWidth={3} />
      </button>
    </div>
  );
}
