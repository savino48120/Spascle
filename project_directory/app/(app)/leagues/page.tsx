import type { Metadata } from "next";
import { ArrowDown, ArrowUp, CalendarClock, Minus, ShieldOff, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu, UserMenuFallback } from "@/components/auth/user-menu";
import { GuestPrompt } from "@/components/gamification/journey/guest-prompt";
import { LeagueLeaderboard } from "@/components/gamification/leagues/league-leaderboard";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { StatsBar } from "@/components/gamification/stats/stats-bar";
import { SiteLogo } from "@/components/layout/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabaseConfig } from "@/lib/env";
import { LEAGUE_COHORT_SIZE, LEAGUE_DEMOTION_COUNT, LEAGUE_PROMOTION_COUNT, LEAGUE_TIER_NAMES } from "@/lib/gamification/leagues";
import { getJourneyState } from "@/services/gamification/get-journey-state";
import type { LeagueOutcome, LeagueStanding } from "@/types/gamification";

export const metadata: Metadata = {
  title: "Leagues",
  description: "Weekly leagues: climb from Copper to Palladium by earning XP with learners at your level.",
  robots: { index: false, follow: false },
};

const HOW_LEAGUES_WORK = [
  `Your first XP of the week puts you in a group of up to ${LEAGUE_COHORT_SIZE} learners in your league.`,
  "Every XP you earn from Monday to Sunday (UTC) counts towards your weekly score.",
  `When the week ends, the top ${LEAGUE_PROMOTION_COUNT} move up a league and the bottom ${LEAGUE_DEMOTION_COUNT} move down. Nobody drops below Copper.`,
  "Others in your group see only your first name and last initial, and your weekly XP.",
] as const;

const LAST_WEEK_RESULTS: Record<LeagueOutcome, { Icon: LucideIcon; tone: "success" | "info" | "warning"; title: string }> = {
  promoted: { Icon: ArrowUp, tone: "success", title: "Promoted!" },
  stayed: { Icon: Minus, tone: "info", title: "You held your place" },
  demoted: { Icon: ArrowDown, tone: "warning", title: "Moved down a league" },
};

/** "in 3 days", "in 5 hours" or "in under an hour", counted from `now`. */
function formatTimeLeft(weekEndsAt: string, now: Date): string {
  const hoursLeft = Math.floor((new Date(weekEndsAt).getTime() - now.getTime()) / (60 * 60 * 1000));
  if (hoursLeft >= 48) return `in ${Math.floor(hoursLeft / 24)} days`;
  if (hoursLeft >= 1) return `in ${hoursLeft} ${hoursLeft === 1 ? "hour" : "hours"}`;
  return "in under an hour";
}

function describeLeagueHeader(league: LeagueStanding, isGuest: boolean): string {
  if (isGuest) return "Sign in to join a weekly league and race learners at your level.";
  if (league.isOptedOut) return "You've opted out of leagues. Your XP, streak and quests still count.";
  if (league.rank === null) return "Earn XP this week to join a group and start climbing.";
  return `You're #${league.rank} of ${league.leaderboard.length} with ${league.weeklyXp} XP this week.`;
}

function TierLadder({ currentTier }: { currentTier: number }) {
  return (
    <Card className="gap-3">
      <h2 className="text-h4 text-foreground">Leagues</h2>
      <ol className="flex flex-wrap gap-2">
        {LEAGUE_TIER_NAMES.map((tierName, tierIndex) => {
          const isCurrentTier = tierIndex + 1 === currentTier;
          return (
            <li
              key={tierName}
              aria-current={isCurrentTier ? "true" : undefined}
              className={
                isCurrentTier
                  ? "rounded-full bg-secondary px-3 py-1 text-body-sm font-semibold text-on-secondary"
                  : "rounded-full bg-surface-secondary px-3 py-1 text-body-sm text-foreground-secondary"
              }
            >
              {tierName}
              {isCurrentTier && <span className="sr-only"> (your league)</span>}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/** Weekly league leaderboard (gamification M7). Personal, so rendered per request. */
export default async function LeaguesPage() {
  const journeyState = await getJourneyState();
  const { stats, isGuest, league } = journeyState;
  const isGuestPromptVisible = isGuest && getSupabaseConfig() !== null;
  const lastWeekResult = league.lastWeek && LAST_WEEK_RESULTS[league.lastWeek.outcome];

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

      <header className="flex items-center gap-4 rounded-2xl bg-secondary p-5 text-on-secondary sm:p-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-h2">{league.tierName}</h1>
          <p className="text-body-sm opacity-90">{describeLeagueHeader(league, isGuest)}</p>
          {league.weekEndsAt && !league.isOptedOut && (
            <p className="flex items-center gap-1.5 text-caption opacity-90">
              <CalendarClock aria-hidden className="size-4" />
              Week ends {formatTimeLeft(league.weekEndsAt, new Date())} (Monday 00:00 UTC)
            </p>
          )}
        </div>
        <SpascleMascot
          pose={league.rank !== null && league.rank <= LEAGUE_PROMOTION_COUNT ? "cheer" : "wave"}
          isAnimated={false}
          title="Spascle"
          className="w-20 shrink-0 sm:w-24"
        />
      </header>

      {isGuestPromptVisible && (
        <GuestPrompt returnPath={ROUTES.leagues} description="Leagues use the XP saved to your account. Lessons stay free without one." />
      )}

      {league.lastWeek && lastWeekResult && (
        <Alert tone={lastWeekResult.tone}>
          <lastWeekResult.Icon aria-hidden />
          <AlertTitle>{lastWeekResult.title}</AlertTitle>
          <AlertDescription>
            Last week you finished #{league.lastWeek.rank} in the {league.lastWeek.tierName}.
          </AlertDescription>
        </Alert>
      )}

      {league.isOptedOut ? (
        <Card className="flex-row items-start gap-3">
          <ShieldOff aria-hidden className="mt-0.5 size-5 shrink-0 text-foreground-muted" />
          <p className="text-body-sm text-foreground-secondary">
            You won&apos;t be placed in a group or shown to other learners. To join again, untick &quot;Keep me out of
            leagues&quot; on your{" "}
            <Link href={ROUTES.profile} className="font-semibold text-primary-emphasis hover:underline">
              profile
            </Link>
            .
          </p>
        </Card>
      ) : league.leaderboard.length > 0 ? (
        <LeagueLeaderboard leaderboard={league.leaderboard} tier={league.tier} />
      ) : (
        !isGuest && (
          <Card className="flex-row items-center gap-3">
            <Trophy aria-hidden className="size-6 shrink-0 text-secondary-emphasis" />
            <p className="text-body-sm text-foreground-secondary">
              No group yet this week.{" "}
              <Link href={ROUTES.journey} className="font-semibold text-primary-emphasis hover:underline">
                Finish a lesson
              </Link>{" "}
              to join one.
            </p>
          </Card>
        )
      )}

      <TierLadder currentTier={league.tier} />

      <Card className="gap-3">
        <h2 className="text-h4 text-foreground">How leagues work</h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-body-sm text-foreground-secondary">
          {HOW_LEAGUES_WORK.map((ruleText) => (
            <li key={ruleText}>{ruleText}</li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
