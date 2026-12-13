import { Shield } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { LeagueStanding } from "@/types/gamification";

/** Weekly league teaser (gamification_mechanics.md §7). Leaderboards arrive in Phase 5. */
export function LeagueCard({ league }: { league: LeagueStanding }) {
  const xpStillNeeded = Math.max(league.xpToJoin - league.weeklyXp, 0);

  return (
    <Card className="flex-row items-center gap-4">
      <span
        aria-hidden
        className="grid size-14 shrink-0 place-items-center rounded-2xl bg-secondary-subtle text-secondary-emphasis"
      >
        <Shield className="size-8 fill-secondary/40" />
      </span>
      <div className="min-w-0">
        <h2 className="text-h4 text-foreground">{league.tierName}</h2>
        <p className="text-body-sm text-foreground-secondary">
          {league.rank === null
            ? `Earn ${xpStillNeeded} more XP this week to join a league and climb the leaderboard.`
            : `You're #${league.rank} this week with ${league.weeklyXp} XP.`}
        </p>
      </div>
    </Card>
  );
}
