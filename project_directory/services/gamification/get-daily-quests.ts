import "server-only";
import { toDailyQuests } from "@/lib/gamification/quests";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DailyQuest } from "@/types/gamification";

/**
 * Today's three quests for the signed-in learner, in their time zone.
 * `get_daily_quests()` stores them on first call, so a refresh never rerolls them.
 *
 * @returns The quests, or `null` when they can't be loaded (the card then shows starter quests).
 */
export async function getDailyQuests(): Promise<DailyQuest[] | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: questRows, error } = await supabase.rpc("get_daily_quests");
  if (error) {
    console.error("[quests] Could not load daily quests:", error.code);
    return null;
  }
  return toDailyQuests(questRows ?? []);
}
