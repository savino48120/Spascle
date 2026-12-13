import { Card } from "@/components/ui/card";
import { getLevelProgress } from "@/lib/gamification/levels";
import { ProgressBar } from "./progress-bar";

/** Current level, title and XP needed for the next level. */
export function LevelCard({ totalXp }: { totalXp: number }) {
  const levelProgress = getLevelProgress(totalXp);

  return (
    <Card className="gap-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-h4 font-bold text-on-secondary shadow-badge-gold"
        >
          {levelProgress.level}
        </span>
        <div className="min-w-0">
          <h2 className="text-h4 text-foreground">Level {levelProgress.level}</h2>
          <p className="text-body-sm text-foreground-secondary">{levelProgress.title}</p>
        </div>
      </div>
      <ProgressBar
        label={`Progress to level ${levelProgress.level + 1}`}
        value={levelProgress.xpIntoLevel}
        max={levelProgress.xpForNextLevel}
        valueText={`${levelProgress.xpIntoLevel} / ${levelProgress.xpForNextLevel} XP`}
      />
      <p className="text-caption text-foreground-muted">
        {levelProgress.xpToNextLevel} XP to <span className="font-semibold text-foreground-secondary">Level {levelProgress.level + 1}</span>
      </p>
    </Card>
  );
}
