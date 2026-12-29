import { Shield } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/lib/constants/routes";
import type { LeagueStanding } from "@/types/gamification";

function describeStanding(league: LeagueStanding): string {
  if (league.isOptedOut) return "You've opted out of leagues. Your XP and streak still count.";
  if (league.rank === null) return "Earn XP this week to join a league and climb the leaderboard.";
  return `You're #${league.rank} this week with ${league.weeklyXp} XP.`;
}

/** The learner's weekly league at a glance (gamification_mechanics.md §7), linking to `/leagues`. */
export function LeagueCard({ league }: { league: LeagueStanding }) {
  return (
    <Card className="flex-row items-center gap-4">
      <span
        aria-hidden
        className="grid size-14 shrink-0 place-items-center rounded-2xl bg-secondary-subtle text-secondary-emphasis"
      >
        <Shield className="size-8 fill-secondary/40" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-h4 text-foreground">{league.tierName}</h2>
          <Link href={ROUTES.leagues} className="shrink-0 text-body-sm font-semibold text-primary-emphasis hover:underline">
            View league
          </Link>
        </div>
        <p className="text-body-sm text-foreground-secondary">{describeStanding(league)}</p>
      </div>
    </Card>
  );
}
