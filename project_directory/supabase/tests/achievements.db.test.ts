import { afterAll, describe, expect, it } from "vitest";
import { ACHIEVEMENTS } from "@/lib/gamification/achievements";
import { adminClient, createAnonClient, createTestLearner, deleteTestLearner, type TestLearner } from "./local-supabase";

interface UnlockedReply {
  slug: string;
  reward_crystals: number;
}

const testLearners: TestLearner[] = [];

async function newLearner() {
  const testLearner = await createTestLearner({ time_zone: "UTC" });
  testLearners.push(testLearner);
  return testLearner;
}

async function syncAchievements(testLearner: TestLearner) {
  const { data, error } = await testLearner.client.rpc("sync_my_achievements");
  if (error) throw new Error(`sync_my_achievements failed: ${error.message}`);
  return data as unknown as { achievements_unlocked: UnlockedReply[]; crystals: number };
}

async function recordCodeRun(testLearner: TestLearner, hasFigure = false) {
  const { data, error } = await testLearner.client.rpc("record_code_run", { has_figure: hasFigure });
  if (error) throw new Error(`record_code_run failed: ${error.message}`);
  return data as unknown as { status: string; achievements_unlocked: UnlockedReply[] };
}

/** Marks a node complete directly (service role), skipping roadmap order: test setup only. */
async function markNodeComplete(testLearner: TestLearner, nodeId: string) {
  const { error } = await adminClient.from("lesson_progress").insert({ user_id: testLearner.userId, node_id: nodeId });
  if (error) throw new Error(`Could not mark ${nodeId} complete: ${error.message}`);
}

async function setStats(testLearner: TestLearner, statsChanges: Record<string, unknown>) {
  const { error } = await adminClient.from("learner_stats").upsert({ user_id: testLearner.userId, ...statsChanges });
  if (error) throw new Error(`Could not set stats: ${error.message}`);
}

async function readUnlockedSlugs(testLearner: TestLearner) {
  const { data } = await testLearner.client.from("user_achievements").select("achievement_slug");
  return (data ?? []).map((unlockedRow) => unlockedRow.achievement_slug).sort();
}

afterAll(async () => {
  await Promise.all(testLearners.map(deleteTestLearner));
});

describe("achievements", () => {
  it("has the same catalogue and rewards as lib/gamification/achievements.ts", async () => {
    const { data, error } = await createAnonClient().from("achievements").select("slug, reward_crystals").order("sort_order");
    expect(error).toBeNull();
    expect(data).toEqual(ACHIEVEMENTS.map((achievement) => ({ slug: achievement.slug, reward_crystals: achievement.rewardCrystals })));
  });

  it("unlocks nothing for a new learner, and refuses guests", async () => {
    const learner = await newLearner();
    expect((await syncAchievements(learner)).achievements_unlocked).toEqual([]);

    const { error } = await createAnonClient().rpc("sync_my_achievements");
    expect(error?.code).toBe("42501");
  });

  it("unlocks First Run on the first code run, once, with its crystals", async () => {
    const learner = await newLearner();
    const firstRun = await recordCodeRun(learner);
    expect(firstRun.achievements_unlocked).toEqual([{ slug: "first-run", reward_crystals: 5 }]);

    const secondRun = await recordCodeRun(learner);
    expect(secondRun.achievements_unlocked).toEqual([]);
    expect((await syncAchievements(learner)).crystals).toBe(5);
  });

  it("unlocks Plot Twist when a run draws a figure, even if the run is rate limited", async () => {
    const learner = await newLearner();
    await recordCodeRun(learner);
    const figureRun = await recordCodeRun(learner, true);
    expect(figureRun.status).toBe("rate_limited");
    expect(figureRun.achievements_unlocked).toEqual([{ slug: "plot-twist", reward_crystals: 10 }]);
  });

  it("unlocks Hello, Lab and Array Wrangler from completed nodes", async () => {
    const learner = await newLearner();
    await markNodeComplete(learner, "scientific-python/array-operations/exercise");
    await markNodeComplete(learner, "python-fundamentals/lab");

    const reply = await syncAchievements(learner);
    expect(reply.achievements_unlocked.map((unlocked) => unlocked.slug)).toEqual(["hello-lab", "array-wrangler"]);
    expect(reply.crystals).toBe(35);
  });

  it("unlocks streak achievements from the longest streak, not the current one", async () => {
    const learner = await newLearner();
    await setStats(learner, { current_streak: 0, longest_streak: 6 });
    expect((await syncAchievements(learner)).achievements_unlocked).toEqual([]);

    await setStats(learner, { current_streak: 0, longest_streak: 30 });
    const reply = await syncAchievements(learner);
    expect(reply.achievements_unlocked.map((unlocked) => unlocked.slug)).toEqual(["steady-hands", "unbreakable"]);
    expect(await readUnlockedSlugs(learner)).toEqual(["steady-hands", "unbreakable"]);
  });

  it("lets learners read only their own unlocks and never write them", async () => {
    const learner = await newLearner();
    const otherLearner = await newLearner();
    await recordCodeRun(otherLearner);

    expect(await readUnlockedSlugs(learner)).toEqual([]);
    const { error: insertError } = await learner.client
      .from("user_achievements")
      .insert({ user_id: learner.userId, achievement_slug: "unbreakable" });
    expect(insertError).not.toBeNull();
    const { error: catalogueError } = await learner.client.from("achievements").update({ reward_crystals: 100 }).eq("slug", "first-run");
    expect(catalogueError).not.toBeNull();
  });

  it("keeps the internal grant function away from learners", async () => {
    const learner = await newLearner();
    const { error } = await learner.client.rpc("sync_achievements", { target_user_id: learner.userId });
    expect(error).not.toBeNull();
  });
});

describe("delete_my_account", () => {
  it("deletes only the signed-in learner and all their data", async () => {
    const learner = await createTestLearner({ time_zone: "UTC" });
    const otherLearner = await newLearner();
    await recordCodeRun(learner);

    const { error } = await learner.client.rpc("delete_my_account");
    expect(error).toBeNull();

    const { data: deletedUser } = await adminClient.auth.admin.getUserById(learner.userId);
    expect(deletedUser.user).toBeNull();
    const { count: profileCount } = await adminClient.from("profiles").select("*", { count: "exact", head: true }).eq("id", learner.userId);
    expect(profileCount).toBe(0);
    for (const tableName of ["learner_stats", "user_achievements", "daily_quests"] as const) {
      const { count } = await adminClient.from(tableName).select("*", { count: "exact", head: true }).eq("user_id", learner.userId);
      expect(count, tableName).toBe(0);
    }
    const { data: otherUser } = await adminClient.auth.admin.getUserById(otherLearner.userId);
    expect(otherUser.user?.id).toBe(otherLearner.userId);
  });

  it("refuses guests", async () => {
    const { error } = await createAnonClient().rpc("delete_my_account");
    expect(error?.code).toBe("42501");
  });
});
