"use client";

import { Gem, Snowflake } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MAX_STREAK_FREEZES, STREAK_FREEZE_PRICE } from "@/lib/gamification/quests";
import { cn } from "@/lib/utils";
import { buyStreakFreeze, type BuyStreakFreezeStatus } from "@/services/gamification/actions";

interface StreakFreezeShopProps {
  crystals: number;
  streakFreezes: number;
  /** Signed out: the button is replaced by a note (the server would refuse anyway). */
  isGuest: boolean;
}

const PURCHASE_MESSAGES: Record<BuyStreakFreezeStatus, string> = {
  purchased: "Freeze ready. It will cover a missed day automatically.",
  "not-enough-crystals": "Not enough crystals yet. Quests are the quickest way to earn them.",
  "max-freezes": `You already hold ${MAX_STREAK_FREEZES} freezes, the most you can keep.`,
  guest: "Sign in to buy streak freezes.",
  error: "Something went wrong. Your crystals are safe; please try again.",
};

/**
 * Shows the freezes held and buys one for crystals (gamification_mechanics.md §3–4).
 * The counts update from the server's reply; the database enforces price and limit.
 */
export function StreakFreezeShop({ crystals, streakFreezes, isGuest }: StreakFreezeShopProps) {
  const [balance, setBalance] = useState({ crystals, streakFreezes });
  const [purchaseStatus, setPurchaseStatus] = useState<BuyStreakFreezeStatus | null>(null);
  const [isBuying, startBuying] = useTransition();

  const isAtMaximum = balance.streakFreezes >= MAX_STREAK_FREEZES;
  const canAfford = balance.crystals >= STREAK_FREEZE_PRICE;

  function handleBuy() {
    startBuying(async () => {
      const purchaseResult = await buyStreakFreeze();
      setPurchaseStatus(purchaseResult.status);
      if (purchaseResult.crystals !== undefined && purchaseResult.streakFreezes !== undefined) {
        setBalance({ crystals: purchaseResult.crystals, streakFreezes: purchaseResult.streakFreezes });
      }
    });
  }

  return (
    <Card className="gap-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-info-subtle text-info-emphasis">
          <Snowflake className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-h4 text-foreground">Streak freezes</h2>
          <p className="text-body-sm text-foreground-secondary">
            Each freeze covers one missed day, so your streak survives a busy day. You also earn one free at every 7th day of a
            streak.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2" aria-label={`${balance.streakFreezes} of ${MAX_STREAK_FREEZES} freezes held`} role="img">
        {Array.from({ length: MAX_STREAK_FREEZES }, (_, slotIndex) => (
          <span
            key={slotIndex}
            className={cn(
              "grid size-10 place-items-center rounded-full border-2",
              slotIndex < balance.streakFreezes
                ? "border-info-border bg-info-subtle text-info-emphasis"
                : "border-dashed border-border text-foreground-muted",
            )}
          >
            <Snowflake aria-hidden className="size-5" />
          </span>
        ))}
        <span className="ml-1 text-body-sm text-foreground-secondary">
          {balance.streakFreezes} / {MAX_STREAK_FREEZES} held
        </span>
      </div>

      {isGuest ? (
        <p className="text-body-sm text-foreground-muted">Sign in to collect crystals and buy streak freezes.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleBuy} isLoading={isBuying} disabled={isAtMaximum || !canAfford}>
            {!isBuying && <Gem aria-hidden />}
            Buy for {STREAK_FREEZE_PRICE} crystals
          </Button>
          <span className="text-body-sm text-foreground-secondary">
            You have <strong className="font-semibold text-foreground">{balance.crystals}</strong> crystals
          </span>
        </div>
      )}

      <p role="status" className="text-body-sm text-foreground-secondary empty:hidden">
        {purchaseStatus
          ? PURCHASE_MESSAGES[purchaseStatus]
          : !isGuest && isAtMaximum
            ? PURCHASE_MESSAGES["max-freezes"]
            : !isGuest && !canAfford
              ? `Earn ${STREAK_FREEZE_PRICE - balance.crystals} more crystals to buy one.`
              : ""}
      </p>
    </Card>
  );
}
