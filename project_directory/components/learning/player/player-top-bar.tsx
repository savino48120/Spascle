import { X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GlobalContextSelect } from "@/components/learning/context/global-context-select";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ROUTES } from "@/lib/constants/routes";

interface PlayerTopBarProps {
  /** Small label above the title, e.g. the module name. */
  eyebrow: string;
  title: string;
  /** Steps finished so far and the total, drawn as a segmented bar. Omit for single-step pages. */
  progress?: { completedCount: number; totalCount: number };
  /** Server-rendered account menu (`UserMenu` in `Suspense`). */
  accountMenu?: ReactNode;
}

/**
 * Slim top bar of the lesson player: close (back to the Journey), the
 * lesson title, step progress, scientific field, theme and account.
 */
export function PlayerTopBar({ eyebrow, title, progress, accountMenu }: PlayerTopBarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-surface px-3 sm:gap-4 sm:px-5">
      <Link
        href={ROUTES.journey}
        aria-label="Close and go back to your journey"
        className="grid size-10 shrink-0 place-items-center rounded-lg text-foreground-secondary transition-colors hover:bg-surface-secondary hover:text-foreground"
      >
        <X aria-hidden className="size-6" />
      </Link>

      <div className="min-w-0 flex-1 sm:flex-none sm:basis-64 lg:basis-80">
        <p className="truncate text-caption font-semibold tracking-wide text-foreground-muted uppercase">{eyebrow}</p>
        <h1 className="truncate text-body-lg font-bold text-foreground">{title}</h1>
      </div>

      {progress ? <StepProgressBar {...progress} /> : <div className="hidden flex-1 sm:block" />}

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div className="hidden md:block">
          <GlobalContextSelect />
        </div>
        <ThemeToggle />
        {accountMenu}
      </div>
    </header>
  );
}

function StepProgressBar({ completedCount, totalCount }: { completedCount: number; totalCount: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Lesson progress"
      aria-valuemin={0}
      aria-valuemax={totalCount}
      aria-valuenow={completedCount}
      aria-valuetext={`${completedCount} of ${totalCount} steps done`}
      className="hidden flex-1 gap-1.5 sm:flex"
    >
      {Array.from({ length: totalCount }, (_, segmentIndex) => (
        <span
          key={segmentIndex}
          className={
            segmentIndex < completedCount
              ? "h-2.5 flex-1 rounded-full bg-node-complete transition-colors"
              : segmentIndex === completedCount
                ? "h-2.5 flex-1 rounded-full bg-node-current transition-colors"
                : "h-2.5 flex-1 rounded-full bg-surface-secondary transition-colors"
          }
        />
      ))}
    </div>
  );
}
