import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu, UserMenuFallback } from "@/components/auth/user-menu";
import { JourneyRoadmap, CURRENT_NODE_ELEMENT_ID } from "@/components/gamification/journey/journey-roadmap";
import { GuestPrompt } from "@/components/gamification/journey/guest-prompt";
import { JumpToCurrentButton } from "@/components/gamification/journey/jump-to-current-button";
import { ModuleBanner } from "@/components/gamification/journey/module-banner";
import { DailyQuestsCard } from "@/components/gamification/stats/daily-quests-card";
import { LeagueCard } from "@/components/gamification/stats/league-card";
import { LevelCard } from "@/components/gamification/stats/level-card";
import { StatsBar } from "@/components/gamification/stats/stats-bar";
import { SiteLogo } from "@/components/layout/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabaseConfig } from "@/lib/env";
import { findActiveSection } from "@/lib/gamification/roadmap";
import { getJourneyState } from "@/services/gamification/get-journey-state";
import type { JourneyState } from "@/types/gamification";

export const metadata: Metadata = {
  title: "Your Journey",
  description: "Your Python learning roadmap: lessons, exercises and labs, with XP, streaks and daily quests.",
  // Personal page; keep it out of search results until the feature ships (M8).
  robots: { index: false, follow: false },
};

function ProgressCards({ journeyState }: { journeyState: JourneyState }) {
  return (
    <>
      <LevelCard totalXp={journeyState.stats.totalXp} />
      <DailyQuestsCard
        dailyQuests={journeyState.dailyQuests}
        headerAction={
          <Link href={ROUTES.quests} className="text-body-sm font-semibold text-primary-emphasis hover:underline">
            View all
          </Link>
        }
      />
      <LeagueCard league={journeyState.league} />
    </>
  );
}

/**
 * The gamified learning roadmap (journey_page_ui_spec.md). Reads the session,
 * so it renders at request time behind `loading.tsx`.
 */
export default async function JourneyPage() {
  const journeyState = await getJourneyState();
  const activeSection = findActiveSection(journeyState.sections);
  const isGuestPromptVisible = journeyState.isGuest && getSupabaseConfig() !== null;

  return (
    <div className="mx-auto flex w-full max-w-6xl gap-10 px-4 sm:px-6 lg:px-8">
      <main id="main-content" className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-20 -mx-4 flex flex-col gap-3 bg-background/95 px-4 pt-3 pb-4 backdrop-blur sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:pt-6">
          <div className="flex items-center justify-between gap-2 xl:hidden">
            <SiteLogo className="lg:hidden" wordmarkClassName="hidden sm:inline" />
            <StatsBar stats={journeyState.stats} className="min-w-0 flex-1 justify-end sm:justify-start sm:gap-4" />
            <ThemeToggle className="lg:hidden" />
            <div className="lg:hidden">
              <Suspense fallback={<UserMenuFallback />}>
                <UserMenu />
              </Suspense>
            </div>
          </div>
          {activeSection && <ModuleBanner section={activeSection} moduleCount={journeyState.sections.length} />}
        </div>

        {isGuestPromptVisible && <GuestPrompt />}

        <div className="pt-6">
          <JourneyRoadmap sections={journeyState.sections} />
        </div>

        <JumpToCurrentButton targetElementId={CURRENT_NODE_ELEMENT_ID} />

        <section aria-label="Your progress" className="flex flex-col gap-4 pb-8 xl:hidden">
          <ProgressCards journeyState={journeyState} />
        </section>
      </main>

      <aside
        aria-label="Your progress"
        className="sticky top-0 hidden h-dvh w-80 shrink-0 flex-col gap-5 overflow-y-auto py-6 xl:flex"
      >
        <StatsBar stats={journeyState.stats} />
        <ProgressCards journeyState={journeyState} />
      </aside>
    </div>
  );
}
