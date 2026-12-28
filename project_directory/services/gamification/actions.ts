"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ROUTES } from "@/lib/constants/routes";
import { toUnlockedAchievements } from "@/lib/gamification/achievements";
import { toCompletedQuests } from "@/lib/gamification/quests";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { completedQuestSchema, unlockedAchievementSchema } from "@/lib/validations/progress";
import { getCurrentUser } from "@/services/auth/get-current-user";
import type { UnlockedAchievement } from "@/types/gamification";
import type { CompletedQuest } from "@/types/progress";

const recordCodeRunResponseSchema = z.object({
  status: z.enum(["recorded", "rate_limited"]),
  quests_completed: z.array(completedQuestSchema),
  achievements_unlocked: z.array(unlockedAchievementSchema),
});

export interface CodeRunResult {
  questsCompleted: CompletedQuest[];
  achievementsUnlocked: UnlockedAchievement[];
}

const NOTHING_NEW: CodeRunResult = { questsCompleted: [], achievementsUnlocked: [] };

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
 * Counts one finished code run towards today's "Run code" quest and the
 * First Run and Plot Twist achievements. Never awards XP; the database counts
 * at most one run every 3 seconds. Guests are ignored.
 *
 * @param hasFigure - Whether the run drew a Matplotlib figure (reported by the browser, decision D3).
 * @returns Quests and achievements this run finished (usually none).
 */
export async function recordCodeRun(hasFigure?: unknown): Promise<CodeRunResult> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NOTHING_NEW;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NOTHING_NEW;

  const { data: databaseResponse, error } = await supabase.rpc("record_code_run", { has_figure: hasFigure === true });
  if (error) {
    console.error("[quests] record_code_run failed:", error.code);
    return NOTHING_NEW;
  }
  const parsedResponse = recordCodeRunResponseSchema.safeParse(databaseResponse);
  if (!parsedResponse.success) {
    console.error("[quests] Unexpected record_code_run response shape");
    return NOTHING_NEW;
  }

  const codeRunResult: CodeRunResult = {
    questsCompleted: toCompletedQuests(parsedResponse.data.quests_completed),
    achievementsUnlocked: toUnlockedAchievements(parsedResponse.data.achievements_unlocked),
  };
  if (codeRunResult.questsCompleted.length > 0 || codeRunResult.achievementsUnlocked.length > 0) {
    revalidatePath(ROUTES.journey);
    revalidatePath(ROUTES.quests);
    revalidatePath(ROUTES.profile);
  }
  return codeRunResult;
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
