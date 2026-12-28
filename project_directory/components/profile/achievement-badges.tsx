import { Award, ChartLine, FlaskConical, Gem, Grid3x3, Lock, ShieldCheck, Terminal, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AchievementBadge, AchievementSlug } from "@/types/gamification";

const ACHIEVEMENT_ICONS: Record<AchievementSlug, LucideIcon> = {
  "first-run": Terminal,
  "hello-lab": FlaskConical,
  "array-wrangler": Grid3x3,
  "plot-twist": ChartLine,
  "steady-hands": Award,
  unbreakable: ShieldCheck,
};

const UNLOCKED_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * The learner's achievements as badges (gamification_mechanics.md §8).
 * Locked badges stay visible, greyed out with a lock, so learners can see
 * what to aim for; the state is written out, not shown by colour alone.
 */
export function AchievementBadges({ badges }: { badges: AchievementBadge[] }) {
  const unlockedCount = badges.filter((badge) => badge.unlockedAt).length;

  return (
    <Card className="gap-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-h4 text-foreground">Achievements</h2>
        <p className="text-body-sm text-foreground-secondary">
          {unlockedCount} of {badges.length} unlocked
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {badges.map((badge) => {
          const BadgeIcon = ACHIEVEMENT_ICONS[badge.slug];
          const isUnlocked = badge.unlockedAt !== null;
          return (
            <li
              key={badge.slug}
              className={cn(
                "flex flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center",
                isUnlocked ? "border-secondary-subtle-border bg-secondary-subtle" : "border-dashed border-border bg-surface-secondary",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "relative grid size-14 place-items-center rounded-full border-4",
                  isUnlocked ? "border-secondary bg-surface text-secondary-emphasis" : "border-border bg-surface text-foreground-muted",
                )}
              >
                <BadgeIcon className="size-6" />
                {!isUnlocked && (
                  <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border-2 border-surface bg-foreground-muted text-surface">
                    <Lock className="size-3" />
                  </span>
                )}
              </span>
              <span className={cn("text-body-sm font-bold", isUnlocked ? "text-foreground" : "text-foreground-secondary")}>{badge.title}</span>
              <span className="text-caption text-foreground-secondary">{badge.description}</span>
              <span className="mt-auto flex items-center gap-1 text-caption font-semibold">
                {isUnlocked && badge.unlockedAt ? (
                  <span className="text-secondary-emphasis">Unlocked {UNLOCKED_DATE_FORMAT.format(new Date(badge.unlockedAt))}</span>
                ) : (
                  <>
                    <span className="sr-only">Locked. Reward: </span>
                    <Gem aria-hidden className="size-3.5 text-info-emphasis" />
                    <span className="text-info-emphasis">+{badge.rewardCrystals}</span>
                    <span className="sr-only"> crystals</span>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
