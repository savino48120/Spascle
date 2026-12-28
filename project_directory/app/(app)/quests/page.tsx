import type { Metadata } from "next";
import { Gem, Zap } from "lucide-react";
import { Suspense } from "react";
import { UserMenu, UserMenuFallback } from "@/components/auth/user-menu";
import { GuestPrompt } from "@/components/gamification/journey/guest-prompt";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { StreakFreezeShop } from "@/components/gamification/quests/streak-freeze-shop";
import { DailyQuestsCard } from "@/components/gamification/stats/daily-quests-card";
import { StatsBar } from "@/components/gamification/stats/stats-bar";
import { SiteLogo } from "@/components/layout/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabaseConfig } from "@/lib/env";
import { getJourneyState } from "@/services/gamification/get-journey-state";

export const metadata: Metadata = {
  title: "Quests",
  description: "Today's three quests, the crystals they earn, and streak freezes to protect your streak.",
  robots: { index: false, follow: false },
};

const HOW_QUESTS_WORK = [
  "Three new quests every day at midnight, your time. They stay the same all day.",
  "Progress counts as you learn: finish lessons and exercises, earn XP, run code.",
  "Each finished quest pays crystals straight away. XP also earns 1 crystal per 10 XP.",
] as const;

/** Daily quests and the streak freeze shop (gamification M5). Personal, so rendered per request. */
export default async function QuestsPage() {
  const journeyState = await getJourneyState();
  const { stats, isGuest } = journeyState;
  const isGuestPromptVisible = isGuest && getSupabaseConfig() !== null;
  const completedQuestCount = journeyState.dailyQuests.filter((dailyQuest) => dailyQuest.progress >= dailyQuest.target).length;

  return (
    <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-4 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between gap-2">
        <SiteLogo className="lg:hidden" wordmarkClassName="hidden sm:inline" />
        <StatsBar stats={stats} className="min-w-0 flex-1 justify-end sm:gap-4 lg:justify-start" />
        <ThemeToggle className="lg:hidden" />
        <div className="lg:hidden">
          <Suspense fallback={<UserMenuFallback />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>

      <header className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-on-primary sm:p-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-h2">Daily quests</h1>
          <p className="text-body-sm opacity-90">
            {isGuest
              ? "Sign in to get three quests a day and earn crystals."
              : completedQuestCount === journeyState.dailyQuests.length
                ? "All done for today. New quests arrive at midnight."
                : `${completedQuestCount} of ${journeyState.dailyQuests.length} done today. Keep going!`}
          </p>
        </div>
        <SpascleMascot pose={completedQuestCount > 0 ? "cheer" : "wave"} isAnimated={false} title="Spascle" className="w-20 shrink-0 sm:w-24" />
      </header>

      {isGuestPromptVisible && (
        <GuestPrompt
          returnPath={ROUTES.quests}
          description="Quests, crystals and streak freezes are saved to your account. Lessons stay free without one."
        />
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <DailyQuestsCard dailyQuests={journeyState.dailyQuests} />
        <StreakFreezeShop crystals={stats.crystals} streakFreezes={stats.streakFreezes} isGuest={isGuest} />
      </div>

      <Card className="gap-3">
        <h2 className="text-h4 text-foreground">How quests work</h2>
        <ul className="flex flex-col gap-2 text-body-sm text-foreground-secondary">
          {HOW_QUESTS_WORK.map((ruleText, ruleIndex) => (
            <li key={ruleText} className="flex items-start gap-2">
              {ruleIndex === 2 ? (
                <Gem aria-hidden className="mt-0.5 size-4 shrink-0 text-info-emphasis" />
              ) : (
                <Zap aria-hidden className="mt-0.5 size-4 shrink-0 fill-xp text-xp" />
              )}
              {ruleText}
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
