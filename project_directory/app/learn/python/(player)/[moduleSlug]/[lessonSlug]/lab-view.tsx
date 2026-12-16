import type { ReactNode } from "react";
import { LessonNavigation } from "@/components/learning/lesson/lesson-navigation";
import { PlayerTopBar } from "@/components/learning/player/player-top-bar";
import { UnderConstructionNotice } from "@/components/shared/under-construction-notice";
import { findLabLocation } from "@/lib/course";

/**
 * A module's guided lab: a placeholder until lab content is written. Cached
 * so the prefetched "Next" link from the module's last exercise resolves it
 * before the click.
 */
export async function LabView({ moduleSlug, accountMenu }: { moduleSlug: string; accountMenu: ReactNode }) {
  "use cache";

  const labLocation = findLabLocation(moduleSlug);
  if (!labLocation) return null;
  const { courseModule, previousLesson, nextLesson } = labLocation;

  return (
    <>
      <PlayerTopBar
        eyebrow={`Module ${courseModule.displayOrder}`}
        title={`Lab – ${courseModule.title}`}
       
        accountMenu={accountMenu}
      />
      <main id="main-content" className="flex-1 overflow-y-auto px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-3">
        <p className="text-label text-secondary-emphasis">Module {courseModule.displayOrder} lab</p>
        <h1 className="text-h1 text-balance text-foreground">Lab – {courseModule.title}</h1>
      </header>

      <UnderConstructionNotice />

      <LessonNavigation previousLesson={previousLesson} nextLesson={nextLesson} />
        </div>
      </main>
    </>
  );
}
