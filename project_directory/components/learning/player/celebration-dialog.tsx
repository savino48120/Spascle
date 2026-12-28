"use client";

import { ArrowRight, Award, ChevronsUp, CircleAlert, CircleCheck, Flame, Gem, Route, Snowflake, Target, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";
import type { UnlockedAchievement } from "@/types/gamification";
import type { CompletedQuest, NodeCompletionResult, NodeCompletionStatus } from "@/types/progress";

const CONFETTI_COLOURS = ["bg-secondary", "bg-node-current", "bg-xp", "bg-crystal", "bg-success", "bg-streak"] as const;

/** Fixed confetti layout so server and client render the same pieces (no Math.random in render). */
const CONFETTI_PIECES = Array.from({ length: 36 }, (_, pieceIndex) => ({
  id: pieceIndex,
  leftPercent: (pieceIndex * 37) % 100,
  delaySeconds: ((pieceIndex * 7) % 12) / 10,
  colourClass: CONFETTI_COLOURS[pieceIndex % CONFETTI_COLOURS.length],
  shapeClass: pieceIndex % 3 === 0 ? "size-2.5 rounded-full" : "h-3.5 w-2 rounded-sm",
}));

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden">
      {CONFETTI_PIECES.map((confettiPiece) => (
        <span
          key={confettiPiece.id}
          className={cn("absolute -top-4 animate-confetti", confettiPiece.colourClass, confettiPiece.shapeClass)}
          style={{ left: `${confettiPiece.leftPercent}%`, animationDelay: `${confettiPiece.delaySeconds}s` }}
        />
      ))}
    </div>
  );
}

export interface CelebrationNextStep {
  href: string;
  title: string;
}

interface CelebrationDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** e.g. "Lesson complete!" */
  heading: string;
  /** What was finished, e.g. the lesson title. */
  completedTitle: string;
  /** The step's usual XP, shown until the server reports what was actually awarded (and to guests). */
  xpEarned: number;
  /** Optional extra achievement line, e.g. the quiz score. */
  highlight?: string;
  /** Where "Continue" goes; `null` at the end of the course. */
  nextStep: CelebrationNextStep | null;
  /** Result of saving the completion; `null` while saving. Guests see the account prompt instead. */
  completionResult?: NodeCompletionResult | null;
  /** Server-rendered prompt shown to guests (renders nothing for signed-in learners). */
  accountPrompt?: ReactNode;
}

const COMPLETION_NOTICES: Partial<Record<NodeCompletionStatus, { tone: "success" | "warning"; message: ReactNode }>> = {
  saved: { tone: "success", message: "Progress saved to your journey" },
  "already-saved": { tone: "success", message: "Already on your journey. Reviews earn a little XP, up to 5 a day" },
  locked: {
    tone: "warning",
    message: (
      <>
        Not saved yet: finish the earlier steps on{" "}
        <Link href={ROUTES.journey} className="font-semibold underline">
          your journey
        </Link>{" "}
        first.
      </>
    ),
  },
  "rate-limited": { tone: "warning", message: "Not saved: that was a lot at once. Finish this step again in a minute." },
  error: { tone: "warning", message: "We couldn't save your progress. Check your connection and finish this step again." },
};

function CompletionNotice({ completionStatus }: { completionStatus: NodeCompletionStatus | null }) {
  const completionNotice = completionStatus ? COMPLETION_NOTICES[completionStatus] : undefined;
  return (
    <div role="status" className="empty:hidden">
      {completionNotice && (
        <p
          className={cn(
            "flex items-start gap-2 rounded-lg px-3 py-2 text-left text-body-sm",
            completionNotice.tone === "success" ? "bg-success-subtle text-success-emphasis" : "bg-warning-subtle text-warning-emphasis",
          )}
        >
          {completionNotice.tone === "success" ? (
            <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          ) : (
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          )}
          <span>{completionNotice.message}</span>
        </p>
      )}
    </div>
  );
}

function LevelUpBanner({ level, title }: { level: number; title: string }) {
  return (
    <div className="flex w-full animate-pop-in items-center gap-3 rounded-2xl border border-primary-subtle-border bg-primary-subtle px-4 py-3 text-left [animation-delay:0.5s]">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-on-primary">
        <ChevronsUp className="size-6" />
      </span>
      <p className="flex flex-col">
        <span className="text-body font-bold text-primary-emphasis">Level up! You reached level {level}</span>
        <span className="text-body-sm text-foreground-secondary">New title: {title}</span>
      </p>
    </div>
  );
}

interface EarnedReward {
  kindLabel: string;
  title: string;
  rewardCrystals: number;
  isAchievement: boolean;
}

/** Achievements unlocked and daily quests finished by this completion, with their crystals. */
function RewardsEarnedList({
  achievementsUnlocked,
  questsCompleted,
}: {
  achievementsUnlocked: UnlockedAchievement[];
  questsCompleted: CompletedQuest[];
}) {
  const earnedRewards: EarnedReward[] = [
    ...achievementsUnlocked.map((achievement) => ({ kindLabel: "Achievement unlocked:", title: achievement.title, rewardCrystals: achievement.rewardCrystals, isAchievement: true })),
    ...questsCompleted.map((quest) => ({ kindLabel: "Quest complete:", title: quest.title, rewardCrystals: quest.rewardCrystals, isAchievement: false })),
  ];
  if (earnedRewards.length === 0) return null;

  return (
    <ul aria-label="Achievements and quests completed" className="flex w-full flex-col gap-2">
      {earnedRewards.map((earnedReward) => (
        <li
          key={`${earnedReward.kindLabel}${earnedReward.title}`}
          className={cn(
            "flex animate-pop-in items-center gap-3 rounded-2xl border px-4 py-2.5 text-left [animation-delay:0.6s]",
            earnedReward.isAchievement ? "border-secondary-subtle-border bg-secondary-subtle" : "border-border bg-surface-secondary",
          )}
        >
          {earnedReward.isAchievement ? (
            <Award aria-hidden className="size-5 shrink-0 text-secondary-emphasis" />
          ) : (
            <Target aria-hidden className="size-5 shrink-0 text-success-emphasis" />
          )}
          <span className="flex-1 text-body-sm">
            <span className="font-semibold text-foreground">{earnedReward.kindLabel}</span>{" "}
            <span className="text-foreground-secondary">{earnedReward.title}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-body-sm font-bold text-info-emphasis">
            <Gem aria-hidden className="size-4" />+{earnedReward.rewardCrystals}
            <span className="sr-only"> crystals</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Celebration shown when a lesson or exercise is finished (M3a): Spascle
 * cheering, confetti, the XP earned and a call to action to continue, plus
 * whether the step was saved to the learner's journey (M3b), and level-up and
 * streak moments from the server's reward (M4), finished daily quests and
 * streak freezes earned or used (M5), and unlocked achievements (M6).
 * Focus starts on "Continue"; Escape or "Stay here" closes it. Confetti and
 * motion are skipped under `prefers-reduced-motion`.
 */
export function CelebrationDialog({
  isOpen,
  onOpenChange,
  heading,
  completedTitle,
  xpEarned,
  highlight,
  nextStep,
  completionResult = null,
  accountPrompt,
}: CelebrationDialogProps) {
  const reward = completionResult?.reward;
  const displayedXp = reward ? reward.xpAwarded : xpEarned;
  const streakLabel = reward?.streakMilestone
    ? `${reward.streakMilestone}-day streak!`
    : reward?.isStreakExtended
      ? `${reward.currentStreak}-day streak`
      : null;

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/50 backdrop-blur-sm" />
        {isOpen && <Confetti />}
        <DialogPrimitive.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 overflow-y-auto",
            "rounded-3xl border border-border bg-surface px-6 pt-6 pb-5 text-center shadow-2xl sm:px-8",
          )}
        >
          <div className="w-28 animate-pop-in sm:w-36">
            <SpascleMascot pose="cheer" title="Spascle cheering" className="w-full" />
          </div>

          <div className="flex flex-col gap-2">
            <DialogPrimitive.Title className="text-h2 text-foreground">{heading}</DialogPrimitive.Title>
            <DialogPrimitive.Description className="text-body text-foreground-secondary">
              You finished <strong className="font-semibold text-foreground">{completedTitle}</strong>.
            </DialogPrimitive.Description>
          </div>

          <ul className="flex flex-wrap justify-center gap-2">
            {displayedXp > 0 && (
              <li className="flex animate-pop-in items-center gap-1.5 rounded-full bg-secondary-subtle px-3 py-1.5 text-body-sm font-bold text-secondary-emphasis [animation-delay:0.2s]">
                <Zap aria-hidden className="size-4 fill-xp text-xp" />+{displayedXp} XP
              </li>
            )}
            {streakLabel && (
              <li className="flex animate-pop-in items-center gap-1.5 rounded-full bg-warning-subtle px-3 py-1.5 text-body-sm font-bold text-warning-emphasis [animation-delay:0.3s]">
                <Flame aria-hidden className="size-4 fill-streak text-streak" />
                {streakLabel}
              </li>
            )}
            {reward?.isStreakFreezeEarned && (
              <li className="flex animate-pop-in items-center gap-1.5 rounded-full bg-info-subtle px-3 py-1.5 text-body-sm font-bold text-info-emphasis [animation-delay:0.32s]">
                <Snowflake aria-hidden className="size-4" />
                Streak freeze earned
              </li>
            )}
            {reward && reward.streakFreezesUsed > 0 && (
              <li className="flex animate-pop-in items-center gap-1.5 rounded-full bg-info-subtle px-3 py-1.5 text-body-sm font-bold text-info-emphasis [animation-delay:0.32s]">
                <Snowflake aria-hidden className="size-4" />
                {reward.streakFreezesUsed === 1 ? "A freeze saved your streak" : `${reward.streakFreezesUsed} freezes saved your streak`}
              </li>
            )}
            {highlight && (
              <li className="flex animate-pop-in items-center gap-1.5 rounded-full bg-success-subtle px-3 py-1.5 text-body-sm font-bold text-success-emphasis [animation-delay:0.35s]">
                <Trophy aria-hidden className="size-4" />
                {highlight}
              </li>
            )}
          </ul>

          {reward?.levelUp && <LevelUpBanner level={reward.levelUp.level} title={reward.levelUp.title} />}
          {reward && <RewardsEarnedList achievementsUnlocked={reward.achievementsUnlocked} questsCompleted={reward.questsCompleted} />}
          <CompletionNotice completionStatus={completionResult?.status ?? null} />
          {accountPrompt}

          <div className="flex w-full flex-col gap-2">
            {nextStep ? (
              <Button asChild size="lg" className="w-full">
                <Link href={nextStep.href} autoFocus>
                  Continue
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="w-full">
                <Link href={ROUTES.journey} autoFocus>
                  <Route aria-hidden />
                  Back to your journey
                </Link>
              </Button>
            )}
            {nextStep && <p className="text-body-sm text-foreground-muted">Up next: {nextStep.title}</p>}
            <div className="flex justify-center gap-4">
              {nextStep && (
                <Link href={ROUTES.journey} className="text-body-sm font-semibold text-primary-emphasis hover:underline">
                  Your journey
                </Link>
              )}
              <DialogPrimitive.Close className="text-body-sm font-semibold text-foreground-secondary hover:text-foreground hover:underline">
                Stay here
              </DialogPrimitive.Close>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
