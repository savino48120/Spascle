import { BookOpenCheck, Gem, Play, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DailyQuest, DailyQuestKind } from "@/types/gamification";
import { ProgressBar } from "./progress-bar";

const QUEST_ICONS: Record<DailyQuestKind, { Icon: LucideIcon; className: string }> = {
  "earn-xp": { Icon: Zap, className: "fill-xp text-xp" },
  "complete-lessons": { Icon: BookOpenCheck, className: "text-success-emphasis" },
  "run-code": { Icon: Play, className: "fill-crystal text-crystal" },
};

/** Today's three quests with progress and crystal rewards (gamification_mechanics.md §6). */
export function DailyQuestsCard({ dailyQuests }: { dailyQuests: DailyQuest[] }) {
  return (
    <Card className="gap-4">
      <h2 className="text-h4 text-foreground">Daily quests</h2>
      {dailyQuests.length === 0 ? (
        <p className="text-body-sm text-foreground-secondary">New quests arrive tomorrow. Nice work!</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {dailyQuests.map((dailyQuest) => {
            const { Icon, className } = QUEST_ICONS[dailyQuest.kind];
            const isComplete = dailyQuest.progress >= dailyQuest.target;
            return (
              <li key={dailyQuest.id} className="flex items-center gap-3">
                <Icon aria-hidden className={cn("size-7 shrink-0", className)} />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-body-sm font-semibold text-foreground">{dailyQuest.title}</p>
                    <span className="flex shrink-0 items-center gap-1 text-caption font-semibold text-info-emphasis">
                      <Gem aria-hidden className="size-3.5" />
                      {dailyQuest.rewardCrystals}
                      <span className="sr-only"> crystals reward</span>
                    </span>
                  </div>
                  <ProgressBar
                    label={dailyQuest.title}
                    value={dailyQuest.progress}
                    max={dailyQuest.target}
                    valueText={isComplete ? "Complete" : `${dailyQuest.progress} / ${dailyQuest.target}`}
                    tone={isComplete ? "success" : "xp"}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
