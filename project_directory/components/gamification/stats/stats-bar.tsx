import { Flame, Gem, Heart, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LearnerStats } from "@/types/gamification";

interface StatItem {
  label: string;
  /** Hide on the narrowest screens to keep the top bar on one line. */
  isHiddenOnNarrowScreens?: boolean;
  value: number;
  Icon: LucideIcon;
  iconClassName: string;
}

/**
 * Streak, XP, crystals and energy counters (journey_page_ui_spec.md §3).
 * Icons are decorative; each counter has a visually hidden label.
 */
export function StatsBar({ stats, className }: { stats: LearnerStats; className?: string }) {
  const statItems: StatItem[] = [
    {
      label: "day streak",
      value: stats.currentStreak,
      Icon: Flame,
      iconClassName: cn(
        stats.hasStreakToday ? "fill-streak text-streak animate-flicker" : "text-disabled-foreground",
      ),
    },
    { label: "total XP", value: stats.totalXp, Icon: Zap, iconClassName: "fill-xp text-xp" },
    { label: "crystals", value: stats.crystals, Icon: Gem, iconClassName: "fill-crystal/30 text-crystal" },
    { label: `of ${stats.maxEnergy} energy`, value: stats.energy, Icon: Heart, iconClassName: "fill-energy text-energy", isHiddenOnNarrowScreens: true },
  ];

  return (
    <ul className={cn("flex items-center justify-between gap-2", className)}>
      {statItems.map(({ label, value, Icon, iconClassName, isHiddenOnNarrowScreens }) => (
        <li
          key={label}
          className={cn(
            "flex items-center gap-1 rounded-lg px-1.5 py-1.5 text-body font-bold text-foreground transition-colors hover:bg-surface-secondary sm:gap-1.5 sm:px-2",
            isHiddenOnNarrowScreens && "hidden sm:flex",
          )}
        >
          <Icon aria-hidden className={cn("size-6 shrink-0", iconClassName)} />
          <span>
            {value}
            <span className="sr-only"> {label}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
