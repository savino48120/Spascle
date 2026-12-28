import type { Metadata } from "next";
import { Flame, Gem, Trophy, Zap, type LucideIcon } from "lucide-react";
import { Suspense } from "react";
import { UserMenu, UserMenuFallback } from "@/components/auth/user-menu";
import { GuestPrompt } from "@/components/gamification/journey/guest-prompt";
import { LevelCard } from "@/components/gamification/stats/level-card";
import { SiteLogo } from "@/components/layout/site-logo";
import { AchievementBadges } from "@/components/profile/achievement-badges";
import { DeleteAccountForm } from "@/components/profile/delete-account-form";
import { ProfileSettingsForm } from "@/components/profile/profile-settings-form";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Card } from "@/components/ui/card";
import { createStarterStats } from "@/data/gamification/starter-learner";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabaseConfig } from "@/lib/env";
import { getLevelProgress } from "@/lib/gamification/levels";
import { cn } from "@/lib/utils";
import { getLearnerStats } from "@/services/gamification/get-learner-stats";
import { getAchievementBadges } from "@/services/profile/get-achievement-badges";
import { getCurrentProfile } from "@/services/profile/get-current-profile";
import type { LearnerStats } from "@/types/gamification";

export const metadata: Metadata = {
  title: "Profile",
  description: "Your SPASCLE profile: stats, achievements and account settings.",
  robots: { index: false, follow: false },
};

/** IANA zones for the picker, with UTC and the learner's current zone always present. */
function listTimeZones(currentTimeZone: string): string[] {
  return [...new Set(["UTC", currentTimeZone, ...Intl.supportedValuesOf("timeZone")])].sort();
}

function StatTile({ Icon, iconClassName, label, value }: { Icon: LucideIcon; iconClassName: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
      <Icon aria-hidden className={cn("size-6 shrink-0", iconClassName)} />
      <div className="flex min-w-0 flex-col">
        <span className="text-h4 text-foreground tabular-nums">{value}</span>
        <span className="text-caption text-foreground-secondary">{label}</span>
      </div>
    </div>
  );
}

function StatsOverview({ stats }: { stats: LearnerStats }) {
  return (
    <Card className="gap-3">
      <h2 className="text-h4 text-foreground">Stats</h2>
      <div className="grid grid-cols-2 gap-3">
        <StatTile Icon={Zap} iconClassName="fill-xp text-xp" label="Total XP" value={stats.totalXp.toLocaleString("en-GB")} />
        <StatTile Icon={Gem} iconClassName="text-info-emphasis" label="Crystals" value={stats.crystals.toLocaleString("en-GB")} />
        <StatTile Icon={Flame} iconClassName="fill-streak text-streak" label="Day streak" value={String(stats.currentStreak)} />
        <StatTile Icon={Trophy} iconClassName="text-secondary-emphasis" label="Best streak" value={String(stats.longestStreak)} />
      </div>
    </Card>
  );
}

/** Learner profile (gamification M6): stats, achievements, settings and account deletion. Personal, so rendered per request. */
export default async function ProfilePage() {
  const learnerProfile = await getCurrentProfile();
  const [stats, badges] = await Promise.all([
    learnerProfile ? getLearnerStats(learnerProfile) : createStarterStats("Guest learner"),
    getAchievementBadges(learnerProfile?.userId ?? null),
  ]);
  const levelTitle = getLevelProgress(stats.totalXp).title;
  const isGuestPromptVisible = !learnerProfile && getSupabaseConfig() !== null;

  return (
    <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-4 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <SiteLogo wordmarkClassName="hidden sm:inline" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<UserMenuFallback />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>

      <header className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-on-primary sm:p-6">
        <span
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-full bg-secondary text-h2 font-bold text-on-secondary shadow-badge-gold"
        >
          {(learnerProfile?.displayName ?? "G").charAt(0).toUpperCase()}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate text-h2">{learnerProfile?.displayName ?? "Guest learner"}</h1>
          <p className="text-body-sm opacity-90">{learnerProfile ? levelTitle : "Sign in to keep your stats and achievements."}</p>
        </div>
      </header>

      {isGuestPromptVisible && (
        <GuestPrompt
          returnPath={ROUTES.profile}
          description="Your profile, stats and achievements are saved to your account. Lessons stay free without one."
        />
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <LevelCard totalXp={stats.totalXp} />
        <StatsOverview stats={stats} />
      </div>

      <AchievementBadges badges={badges} />

      {learnerProfile && (
        <>
          <ProfileSettingsForm profile={learnerProfile} timeZones={listTimeZones(learnerProfile.timeZone)} />
          <DeleteAccountForm />
        </>
      )}
    </main>
  );
}
