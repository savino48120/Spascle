import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listCourseCatalogueNodes } from "@/lib/course-catalogue";
import { adminClient, createAnonClient, createTestLearner, deleteTestLearner, type TestLearner } from "./local-supabase";

const firstLessonId = listCourseCatalogueNodes().filter((catalogueNode) => catalogueNode.isPublished)[0].id;

interface CompletedQuestReply {
  quest_kind: string;
  target: number;
  reward_crystals: number;
}

interface AwardReply {
  xp_awarded: number;
  total_xp: number;
  crystals: number;
  current_streak: number;
  is_streak_extended: boolean;
  streak_freezes: number;
  streak_freezes_used: number;
  is_streak_freeze_earned: boolean;
  quests_completed: CompletedQuestReply[];
}

const testLearners: TestLearner[] = [];

async function newLearner() {
  const testLearner = await createTestLearner({ time_zone: "UTC" });
  testLearners.push(testLearner);
  return testLearner;
}

async function getDailyQuests(testLearner: TestLearner) {
  const { data, error } = await testLearner.client.rpc("get_daily_quests");
  if (error) throw new Error(`get_daily_quests failed: ${error.message}`);
  return data;
}

/** Replaces one of today's quests (test setup only), so assertions don't depend on the random pick. */
async function setQuest(testLearner: TestLearner, slot: number, questKind: string, target: number, rewardCrystals: number) {
  const [{ quest_date: questDate }] = await getDailyQuests(testLearner);
  const { error } = await adminClient
    .from("daily_quests")
    .update({ quest_kind: questKind, target, reward_crystals: rewardCrystals, progress: 0, completed_at: null })
    .eq("user_id", testLearner.userId)
    .eq("quest_date", questDate)
    .eq("slot", slot);
  if (error) throw new Error(`Could not set quest: ${error.message}`);
}

async function setStats(testLearner: TestLearner, statsChanges: Record<string, unknown>) {
  await adminClient.from("learner_stats").upsert({ user_id: testLearner.userId, ...statsChanges });
}

async function readStats(testLearner: TestLearner) {
  const { data } = await testLearner.client.from("learner_stats").select("crystals, streak_freezes, current_streak").single();
  return data;
}

/** Awards XP on a given UTC day at noon (service role only). */
async function awardXpOn(testLearner: TestLearner, isoDate: string, amount = 10): Promise<AwardReply> {
  const { data, error } = await adminClient.rpc("award_xp", {
    target_user_id: testLearner.userId,
    xp_source_type: "bonus",
    xp_source_id: `day-${isoDate}`,
    xp_amount: amount,
    award_idempotency_key: `test:${isoDate}`,
    occurred_at: `${isoDate}T12:00:00Z`,
  });
  if (error) throw new Error(`award_xp failed: ${error.message}`);
  return data as unknown as AwardReply;
}

async function recordCodeRun(testLearner: TestLearner) {
  const { data, error } = await testLearner.client.rpc("record_code_run");
  if (error) throw new Error(`record_code_run failed: ${error.message}`);
  return data as unknown as { status: string; quests_completed: CompletedQuestReply[] };
}

async function buyStreakFreeze(testLearner: TestLearner) {
  const { data, error } = await testLearner.client.rpc("buy_streak_freeze");
  if (error) throw new Error(`buy_streak_freeze failed: ${error.message}`);
  return data as unknown as { status: string; crystals: number; streak_freezes: number };
}

beforeAll(async () => {
  const { count } = await adminClient.from("course_nodes").select("id", { count: "exact", head: true });
  if (!count) throw new Error("course_nodes is empty: run `npm run db:reset`.");
});

afterAll(async () => {
  await Promise.all(testLearners.map(deleteTestLearner));
});

describe("daily quests", () => {
  it("creates three quests once per day, the same on every call", async () => {
    const learner = await newLearner();
    const firstQuests = await getDailyQuests(learner);
    const secondQuests = await getDailyQuests(learner);

    expect(firstQuests).toHaveLength(3);
    expect(secondQuests).toEqual(firstQuests);
    expect(firstQuests.map((dailyQuest) => dailyQuest.quest_kind).slice(0, 2)).toEqual(["earn-xp", "complete-lessons"]);
    expect(["run-code", "complete-exercise", "perfect-check"]).toContain(firstQuests[2].quest_kind);
    expect(firstQuests.every((dailyQuest) => dailyQuest.progress === 0 && dailyQuest.completed_at === null)).toBe(true);
  });

  it("refuses direct writes and signed-out calls", async () => {
    const learner = await newLearner();
    const [dailyQuest] = await getDailyQuests(learner);

    const { error: updateError } = await learner.client
      .from("daily_quests")
      .update({ progress: dailyQuest.target })
      .eq("user_id", learner.userId);
    expect(updateError?.code).toBe("42501");
    const { error: statsError } = await learner.client.from("learner_stats").update({ crystals: 999 }).eq("user_id", learner.userId);
    expect(statsError?.code).toBe("42501");

    const { error: anonError } = await createAnonClient().rpc("get_daily_quests");
    expect(anonError?.code).toBe("42501");
    const { error: anonBuyError } = await createAnonClient().rpc("buy_streak_freeze");
    expect(anonBuyError?.code).toBe("42501");
  });

  it("only shows a learner their own quests", async () => {
    const [learner, otherLearner] = await Promise.all([newLearner(), newLearner()]);
    await Promise.all([getDailyQuests(learner), getDailyQuests(otherLearner)]);
    const { data } = await learner.client.from("daily_quests").select("user_id");
    expect(new Set(data?.map((questRow) => questRow.user_id))).toEqual(new Set([learner.userId]));
  });

  it("pays a lesson quest's crystals once, when the lesson is completed", async () => {
    const learner = await newLearner();
    await setQuest(learner, 1, "earn-xp", 50, 15);
    await setQuest(learner, 2, "complete-lessons", 1, 5);

    const { data: completion } = await learner.client.rpc("complete_node", { target_node_id: firstLessonId });
    const completionReply = completion as unknown as AwardReply;
    expect(completionReply.quests_completed).toEqual([{ quest_kind: "complete-lessons", target: 1, reward_crystals: 5 }]);
    expect(completionReply.crystals).toBe(1 + 5);

    const { data: review } = await learner.client.rpc("complete_node", { target_node_id: firstLessonId });
    expect((review as unknown as AwardReply).quests_completed).toEqual([]);
    expect((await readStats(learner))?.crystals).toBe(6);

    const quests = await getDailyQuests(learner);
    expect(quests[0]).toMatchObject({ quest_kind: "earn-xp", progress: 12 });
    expect(quests[1]).toMatchObject({ progress: 1 });
    expect(quests[1].completed_at).not.toBeNull();
  });
});

describe("record_code_run", () => {
  it("counts at most one run every 3 seconds and pays the quest once", async () => {
    const learner = await newLearner();
    await setQuest(learner, 3, "run-code", 3, 5);

    expect((await recordCodeRun(learner)).status).toBe("recorded");
    expect((await recordCodeRun(learner)).status).toBe("rate_limited");

    const runResults = [];
    for (let runIndex = 0; runIndex < 3; runIndex += 1) {
      await setStats(learner, { last_code_run_at: null });
      runResults.push(await recordCodeRun(learner));
    }
    expect(runResults[0].quests_completed).toEqual([]);
    expect(runResults[1].quests_completed).toEqual([{ quest_kind: "run-code", target: 3, reward_crystals: 5 }]);
    expect(runResults[2].quests_completed).toEqual([]);

    // 5 from the quest, 5 from the First Run achievement (unlocked once).
    const stats = await readStats(learner);
    expect(stats?.crystals).toBe(10);
    const { data: xpEvents } = await learner.client.from("xp_events").select("id");
    expect(xpEvents).toEqual([]);
  });
});

describe("streak freezes", () => {
  it("are bought for 20 crystals, at most 2 held", async () => {
    const learner = await newLearner();
    expect(await buyStreakFreeze(learner)).toEqual({ status: "not_enough_crystals", crystals: 0, streak_freezes: 0 });

    await setStats(learner, { crystals: 45 });
    expect(await buyStreakFreeze(learner)).toEqual({ status: "purchased", crystals: 25, streak_freezes: 1 });
    expect(await buyStreakFreeze(learner)).toEqual({ status: "purchased", crystals: 5, streak_freezes: 2 });
    await setStats(learner, { crystals: 100 });
    expect(await buyStreakFreeze(learner)).toEqual({ status: "max_freezes", crystals: 100, streak_freezes: 2 });
  });

  it("cover a missed day and are used up", async () => {
    const learner = await newLearner();
    await awardXpOn(learner, "2026-05-01");
    await awardXpOn(learner, "2026-05-02");
    await setStats(learner, { streak_freezes: 1 });

    const afterMissedDay = await awardXpOn(learner, "2026-05-04");
    expect(afterMissedDay).toMatchObject({ current_streak: 3, streak_freezes_used: 1, streak_freezes: 0 });

    const afterTwoMissedDays = await awardXpOn(learner, "2026-05-07");
    expect(afterTwoMissedDays).toMatchObject({ current_streak: 1, streak_freezes_used: 0, streak_freezes: 0 });
  });

  it("are kept when there aren't enough to save the streak", async () => {
    const learner = await newLearner();
    await awardXpOn(learner, "2026-06-01");
    await setStats(learner, { streak_freezes: 1 });
    expect(await awardXpOn(learner, "2026-06-04")).toMatchObject({ current_streak: 1, streak_freezes_used: 0, streak_freezes: 1 });
  });

  it("are earned on every 7th streak day", async () => {
    const learner = await newLearner();
    const awardReplies = [];
    for (let dayOfMonth = 1; dayOfMonth <= 7; dayOfMonth += 1) {
      awardReplies.push(await awardXpOn(learner, `2026-07-0${dayOfMonth}`));
    }
    expect(awardReplies.slice(0, 6).some((awardReply) => awardReply.is_streak_freeze_earned)).toBe(false);
    expect(awardReplies[6]).toMatchObject({ current_streak: 7, is_streak_freeze_earned: true, streak_freezes: 1 });
  });
});
