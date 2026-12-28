import { Route } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu, UserMenuFallback } from "@/components/auth/user-menu";
import { GlobalContextSelect } from "@/components/learning/context/global-context-select";
import { MobileCourseNav } from "@/components/learning/navigation/mobile-course-nav";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { PYTHON_COURSE } from "@/data/python-course";
import { ROUTES } from "@/lib/constants/routes";
import { SiteLogo } from "./site-logo";

/**
 * Compact learning-area header (ui_specification §8.3): brand, current course,
 * a link to the Journey, global scientific-context selector, theme switcher
 * and account menu.
 */
export function LearningHeader({
  publishedLessonKeys,
  exerciseLessonKeys,
  completedNodeIdsPromise,
}: {
  publishedLessonKeys: string[];
  exerciseLessonKeys: string[];
  /** The learner's completed node ids, for ticks in the course drawer. */
  completedNodeIdsPromise?: Promise<string[]>;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="flex h-header items-center gap-2 px-4 sm:gap-4 lg:px-6">
        <MobileCourseNav
          publishedLessonKeys={publishedLessonKeys}
          exerciseLessonKeys={exerciseLessonKeys}
          completedNodeIdsPromise={completedNodeIdsPromise}
        />
        <SiteLogo className="shrink-0" wordmarkClassName="hidden sm:inline" />
        <span aria-hidden className="hidden h-6 w-px bg-divider md:block" />
        <Link
          href={ROUTES.python}
          className="hidden truncate text-body-sm font-medium text-foreground-secondary hover:text-primary-emphasis md:block"
        >
          {PYTHON_COURSE.title}
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          <Link
            href={ROUTES.journey}
            className="hidden shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-body-sm font-medium text-foreground-secondary hover:bg-surface-secondary hover:text-primary-emphasis md:flex"
          >
            <Route aria-hidden className="size-4" />
            Journey
          </Link>
          <GlobalContextSelect />
          <ThemeToggle />
          <Suspense fallback={<UserMenuFallback />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
