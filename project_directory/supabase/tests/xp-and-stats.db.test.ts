import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listCourseCatalogueNodes } from "@/lib/course-catalogue";
import { adminClient, createAnonClient, createTestLearner, deleteTestLearner, type TestLearner } from "./local-supabase";

const publishedNodes = listCourseCatalogueNodes().filter((catalogueNode) => catalogueNode.isPublished);
const firstLessonId = publishedNodes[0].id;

interface CompletionResult {
  status: string;
  xp_awarded?: number;
  previous_total_xp?: number;
  total_xp?: number;
  crystals?: number;
  current_streak?: number;
  is_streak_extended?: boolean;
  quests_completed?: { reward_crystals: number }[];
}

const testLearners: TestLearner[] = [];

async function newLearner(metadata: Record<string, unknown> = {}) {
  const testLearner = await createTestLearner(metadata);
  testLearners.push(testLearner);
  return testLearner;
}

async function completeNode(testLearner: TestLearner, nodeId: string, isKnowledgeCheckFirstTry = false): Promise<CompletionResult> {
  const { data, error } = await testLearner.client.rpc("complete_node", {
    target_node_id: nodeId,
    is_knowledge_check_first_try: isKnowledgeCheckFirstTry,
  });
  if (error) throw new Error(`complete_node failed: ${error.message}`);
  return data as unknown as CompletionResult;
}

/** Awards XP at a given moment (service role only), to simulate learning on different days. */
async function awardXpAt(testLearner: TestLearner, sourceId: string, amount: number, occurredAt: string) {
  const { data, error } = await adminClient.rpc("award_xp", {
    target_user_id: testLearner.userId,
    xp_source_type: "bonus",
    xp_source_id: sourceId,
    xp_amount: amount,
    award_idempotency_key: `test:${sourceId}`,
    occurred_at: occurredAt,
  });
  if (error) throw new Error(`award_xp failed: ${error.message}`);
  return data as unknown as Required<Omit<CompletionResult, "status">>;
}

async function readStats(testLearner: TestLearner) {
  const { data } = await testLearner.client.from("learner_stats").select("total_xp, crystals, current_streak, longest_streak, last_active_date").maybeSingle();
  return data;
}

beforeAll(async () => {
  const { count } = await adminClient.from("course_nodes").select("id", { count: "exact", head: true }).eq("is_published", true);
  if (count !== publishedNodes.length) throw new Error("course_nodes is out of date: run `npm run db:reset`.");
});

afterAll(async () => {
  await Promise.all(testLearners.map(deleteTestLearner));
});

describe("XP from complete_node", () => {
  it("awards each node type's XP once, with crystals and a first streak day", async () => {
    const learner = await newLearner();
    const firstResult = await completeNode(learner, firstLessonId);
    expect(firstResult).toMatchObject({ status: "completed", xp_awarded: 10, previous_total_xp: 0, total_xp: 10, current_streak: 1, is_streak_extended: true });
    // 1 crystal for 10 XP, plus any daily quest this lesson finished (M5).
    const questCrystals = (firstResult.quests_completed ?? []).reduce((total, completedQuest) => total + completedQuest.reward_crystals, 0);
    expect(firstResult.crystals).toBe(1 + questCrystals);

    const exerciseIndex = publishedNodes.findIndex((catalogueNode) => catalogueNode.nodeType === "exercise");
    for (const catalogueNode of publishedNodes.slice(1, exerciseIndex)) await completeNode(learner, catalogueNode.id);
    const statsBeforeExercise = await readStats(learner);
    const exerciseResult = await completeNode(learner, publishedNodes[exerciseIndex].id);
    expect(exerciseResult.xp_awarded).toBe(15);
    expect(exerciseResult.total_xp).toBe((statsBeforeExercise?.total_xp ?? 0) + 15);
    expect(exerciseResult.is_streak_extended).toBe(false);
  });

  it("adds the knowledge-check bonus to a lesson, once", async () => {
    const learner = await newLearner();
    expect(await completeNode(learner, firstLessonId, true)).toMatchObject({ status: "completed", xp_awarded: 15, total_xp: 15 });
    const { data: xpEvents } = await learner.client.from("xp_events").select("source_type, amount").order("id");
    expect(xpEvents).toEqual([
      { source_type: "lesson", amount: 10 },
      { source_type: "bonus", amount: 5 },
    ]);
  });

  it("gives 2 review XP once per node per day, and none for locked or unknown nodes", async () => {
    const learner = await newLearner();
    await completeNode(learner, firstLessonId);
    expect(await completeNode(learner, firstLessonId)).toMatchObject({ status: "already_completed", xp_awarded: 2, total_xp: 12 });
    expect(await completeNode(learner, firstLessonId)).toMatchObject({ status: "already_completed", xp_awarded: 0, total_xp: 12 });
    expect(await completeNode(learner, publishedNodes[5].id)).toEqual({ status: "locked" });
    expect(await completeNode(learner, "no-such/node")).toEqual({ status: "unknown_node" });
    expect((await readStats(learner))?.total_xp).toBe(12);
  });

  it("caps review XP at 5 awards a day", async () => {
    const learner = await newLearner();
    for (const catalogueNode of publishedNodes.slice(0, 6)) await completeNode(learner, catalogueNode.id);
    const reviewAwards = [];
    for (const catalogueNode of publishedNodes.slice(0, 6)) reviewAwards.push((await completeNode(learner, catalogueNode.id)).xp_awarded);
    expect(reviewAwards).toEqual([2, 2, 2, 2, 2, 0]);
  });
});

describe("streaks", () => {
  it("counts a day only from 10 XP, extends on consecutive days and restarts after a gap", async () => {
    const learner = await newLearner({ time_zone: "UTC" });
    expect(await awardXpAt(learner, "d1-a", 5, "2026-03-01T09:00:00Z")).toMatchObject({ current_streak: 0, is_streak_extended: false });
    expect(await awardXpAt(learner, "d1-b", 5, "2026-03-01T18:00:00Z")).toMatchObject({ current_streak: 1, is_streak_extended: true });
    expect(await awardXpAt(learner, "d1-c", 10, "2026-03-01T19:00:00Z")).toMatchObject({ current_streak: 1, is_streak_extended: false });
    expect(await awardXpAt(learner, "d2", 10, "2026-03-02T08:00:00Z")).toMatchObject({ current_streak: 2 });
    expect(await awardXpAt(learner, "d3", 10, "2026-03-03T08:00:00Z")).toMatchObject({ current_streak: 3 });
    expect(await awardXpAt(learner, "d5", 10, "2026-03-05T08:00:00Z")).toMatchObject({ current_streak: 1 });
    expect(await readStats(learner)).toMatchObject({ current_streak: 1, longest_streak: 3, last_active_date: "2026-03-05" });
  });

  it("uses the learner's own time zone for the day boundary", async () => {
    // 23:30 UTC on 1 March is already 2 March in Tokyo (UTC+9) but still 1 March in New York.
    const tokyoLearner = await newLearner({ time_zone: "Asia/Tokyo" });
    await awardXpAt(tokyoLearner, "late", 10, "2026-03-01T23:30:00Z");
    await awardXpAt(tokyoLearner, "next", 10, "2026-03-02T23:30:00Z");
    expect(await readStats(tokyoLearner)).toMatchObject({ current_streak: 2, last_active_date: "2026-03-03" });

    const newYorkLearner = await newLearner({ time_zone: "America/New_York" });
    await awardXpAt(newYorkLearner, "evening", 10, "2026-03-01T23:30:00Z");
    expect(await readStats(newYorkLearner)).toMatchObject({ current_streak: 1, last_active_date: "2026-03-01" });
  });

  it("keeps the streak across a daylight-saving change", async () => {
    // London moves to BST at 01:00 UTC on 29 March 2026; the local day of the 29th is 23 hours long.
    const londonLearner = await newLearner({ time_zone: "Europe/London" });
    await awardXpAt(londonLearner, "sat", 10, "2026-03-28T23:30:00Z");
    await awardXpAt(londonLearner, "sun", 10, "2026-03-29T22:30:00Z");
    await awardXpAt(londonLearner, "mon", 10, "2026-03-29T23:30:00Z");
    expect(await readStats(londonLearner)).toMatchObject({ current_streak: 3, last_active_date: "2026-03-30" });
  });
});

describe("XP and stats security", () => {
  it("refuses direct writes and award_xp calls from learners", async () => {
    const learner = await newLearner();
    const insertResult = await learner.client.from("xp_events").insert({
      user_id: learner.userId, source_type: "bonus", source_id: "forged", amount: 100, idempotency_key: "forged",
    });
    expect(insertResult.error?.code).toBe("42501");
    const statsInsert = await learner.client.from("learner_stats").insert({ user_id: learner.userId, total_xp: 9999 });
    expect(statsInsert.error?.code).toBe("42501");
    const { error } = await learner.client.rpc("award_xp", {
      target_user_id: learner.userId, xp_source_type: "bonus", xp_source_id: "forged", xp_amount: 100, award_idempotency_key: "forged",
    });
    expect(error?.code).toBe("42501");
    expect(await readStats(learner)).toBeNull();
  });

  it("lets learners read only their own XP and stats", async () => {
    const owner = await newLearner();
    const other = await newLearner();
    await completeNode(owner, firstLessonId);
    const { data: otherEvents } = await other.client.from("xp_events").select("id");
    const { data: otherStats } = await other.client.from("learner_stats").select("user_id");
    expect(otherEvents).toEqual([]);
    expect(otherStats).toEqual([]);
    const { data: anonStats, error: anonError } = await createAnonClient().from("learner_stats").select("user_id");
    expect(anonStats).toBeNull();
    expect(anonError?.code).toBe("42501");
  });

  it("deletes XP and stats with the auth user", async () => {
    const learner = await createTestLearner();
    await completeNode(learner, firstLessonId);
    await deleteTestLearner(learner);
    const { data } = await adminClient.from("xp_events").select("id").eq("user_id", learner.userId);
    const { data: statsRows } = await adminClient.from("learner_stats").select("user_id").eq("user_id", learner.userId);
    expect(data).toEqual([]);
    expect(statsRows).toEqual([]);
  });
});
