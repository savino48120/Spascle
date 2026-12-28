"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ROUTES } from "@/lib/constants/routes";
import { toCompletedQuests } from "@/lib/gamification/quests";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { completedQuestSchema } from "@/lib/validations/progress";
import { getCurrentUser } from "@/services/auth/get-current-user";
import type { CompletedQuest } from "@/types/progress";

const recordCodeRunResponseSchema = z.object({
  status: z.enum(["recorded", "rate_limited"]),
  quests_completed: z.array(completedQuestSchema),
});

const buyStreakFreezeResponseSchema = z.object({
  status: z.enum(["purchased", "not_enough_crystals", "max_freezes"]),
  crystals: z.number().int().nonnegative(),
  streak_freezes: z.number().int().min(0).max(2),
});

export type BuyStreakFreezeStatus = "purchased" | "not-enough-crystals" | "max-freezes" | "guest" | "error";

export interface BuyStreakFreezeResult {
  status: BuyStreakFreezeStatus;
  crystals?: number;
  streakFreezes?: number;
}

/**
 * Counts one finished code run towards today's "Run code" quest. Never awards
 * XP; the database counts at most one run every 3 seconds. Guests are ignored.
 *
 * @returns Quests this run finished (usually none).
 */
export async function recordCodeRun(): Promise<CompletedQuest[]> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return [];
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: databaseResponse, error } = await supabase.rpc("record_code_run");
  if (error) {
    console.error("[quests] record_code_run failed:", error.code);
    return [];
  }
  const parsedResponse = recordCodeRunResponseSchema.safeParse(databaseResponse);
  if (!parsedResponse.success) {
    console.error("[quests] Unexpected record_code_run response shape");
    return [];
  }

  const questsCompleted = toCompletedQuests(parsedResponse.data.quests_completed);
  if (questsCompleted.length > 0) {
    revalidatePath(ROUTES.journey);
    revalidatePath(ROUTES.quests);
  }
  return questsCompleted;
}

/**
 * Spends crystals on a streak freeze. The database checks the price and the
 * 2-freeze limit inside one locked transaction.
 *
 * @returns The outcome and, when known, the new crystal and freeze counts.
 */
export async function buyStreakFreeze(): Promise<BuyStreakFreezeResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { status: "guest" };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { status: "guest" };

  const { data: databaseResponse, error } = await supabase.rpc("buy_streak_freeze");
  if (error) {
    console.error("[quests] buy_streak_freeze failed:", error.code);
    return { status: error.code === "42501" ? "guest" : "error" };
  }
  const parsedResponse = buyStreakFreezeResponseSchema.safeParse(databaseResponse);
  if (!parsedResponse.success) {
    console.error("[quests] Unexpected buy_streak_freeze response shape");
    return { status: "error" };
  }

  const { status, crystals, streak_freezes: streakFreezes } = parsedResponse.data;
  if (status === "purchased") {
    revalidatePath(ROUTES.journey);
    revalidatePath(ROUTES.quests);
  }
  const statusFromDatabase: Record<typeof status, BuyStreakFreezeStatus> = {
    purchased: "purchased",
    not_enough_crystals: "not-enough-crystals",
    max_freezes: "max-freezes",
  };
  return { status: statusFromDatabase[status], crystals, streakFreezes };
}
