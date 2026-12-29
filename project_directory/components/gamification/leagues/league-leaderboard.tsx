import { ArrowDown, ArrowUp, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getLeagueZone, LEAGUE_PROMOTION_COUNT, type LeagueZone } from "@/lib/gamification/leagues";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/types/gamification";

const ZONE_RANK_STYLES: Record<LeagueZone, string> = {
  promotion: "bg-success-subtle text-success-emphasis",
  safe: "bg-surface-secondary text-foreground-secondary",
  demotion: "bg-error-subtle text-error-emphasis",
};

function ZoneDivider({ zone }: { zone: "promotion" | "demotion" }) {
  const isPromotion = zone === "promotion";
  const Icon = isPromotion ? ArrowUp : ArrowDown;
  return (
    <div
      aria-hidden
      className={cn(
        "flex items-center gap-2 py-1 text-caption font-semibold",
        isPromotion ? "text-success-emphasis" : "text-error-emphasis",
      )}
    >
      <span className="h-px flex-1 bg-divider" />
      <Icon className="size-3.5" />
      {isPromotion ? "Promotion zone ends" : "Demotion zone"}
      <span className="h-px flex-1 bg-divider" />
    </div>
  );
}

interface LeagueLeaderboardProps {
  leaderboard: LeaderboardEntry[];
  tier: number;
}

/**
 * The cohort ranked by weekly XP, with the promotion and demotion zones that
 * apply when the week closes. Zones are shown in words as well as colour.
 */
export function LeagueLeaderboard({ leaderboard, tier }: LeagueLeaderboardProps) {
  const cohortSize = leaderboard.length;

  return (
    <Card className="gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-h4 text-foreground">This week&apos;s leaderboard</h2>
        <p className="text-caption text-foreground-muted">
          {cohortSize} {cohortSize === 1 ? "learner" : "learners"}
        </p>
      </div>
      <ol className="flex flex-col gap-1">
        {leaderboard.map((entry) => {
          const zone = getLeagueZone(entry.rank, cohortSize, tier);
          const zoneLabel = zone === "promotion" ? ", promotion zone" : zone === "demotion" ? ", demotion zone" : "";
          const hasPromotionDividerBelow = zone === "promotion" && entry.rank === LEAGUE_PROMOTION_COUNT && entry.rank < cohortSize;
          const hasDemotionDividerAbove = zone === "demotion" && entry.rank > 1 && getLeagueZone(entry.rank - 1, cohortSize, tier) !== "demotion";

          return (
            <li key={entry.rank} className="flex flex-col gap-1">
              {hasDemotionDividerAbove && <ZoneDivider zone="demotion" />}
              <div
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2",
                  entry.isMe && "border-2 border-primary-subtle-border bg-primary-subtle",
                )}
                aria-current={entry.isMe ? "true" : undefined}
              >
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-body-sm font-bold", ZONE_RANK_STYLES[zone])}>
                  {entry.rank}
                  <span className="sr-only">{zoneLabel}</span>
                </span>
                <span className="min-w-0 flex-1 truncate text-body-sm font-semibold text-foreground">
                  {entry.displayName}
                  {entry.isMe && <span className="ml-1 font-normal text-foreground-secondary">(you)</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-body-sm font-semibold text-foreground">
                  <Zap aria-hidden className="size-4 fill-xp text-xp" />
                  {entry.weeklyXp}
                  <span className="sr-only"> XP</span>
                </span>
              </div>
              {hasPromotionDividerBelow && <ZoneDivider zone="promotion" />}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
