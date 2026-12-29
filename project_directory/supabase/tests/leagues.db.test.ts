import { afterAll, describe, expect, it } from "vitest";
import { adminClient, createAnonClient, createTestLearner, deleteTestLearner, type TestLearner } from "./local-supabase";

interface LeaderboardEntryReply {
  rank: number;
  display_name: string;
  weekly_xp: number;
  is_me: boolean;
}

interface LeagueReply {
  tier: number;
  week_start: string;
  week_ends_at: string;
  weekly_xp: number;
  is_opted_out: boolean;
  rank: number | null;
  leaderboard: LeaderboardEntryReply[];
  last_week: { tier: number; rank: number; outcome: string } | null;
}

const testLearners: TestLearner[] = [];

async function newLearner(displayName = "League Tester") {
  const testLearner = await createTestLearner({ display_name: displayName, time_zone: "UTC" });
  testLearners.push(testLearner);
  return testLearner;
}

async function newLearners(count: number) {
  return Promise.all(Array.from({ length: count }, (_, learnerIndex) => newLearner(`Fixture ${learnerIndex + 1}`)));
}

/** Records XP straight into xp_events (service role) at a chosen moment: fixture weeks only. */
async function giveXp(testLearner: TestLearner, amount: number, occurredAt: Date) {
  const { error } = await adminClient.from("xp_events").insert({
    user_id: testLearner.userId,
    source_type: "lesson",
    source_id: "fixture",
    amount,
    idempotency_key: `fixture:${crypto.randomUUID()}`,
    created_at: occurredAt.toISOString(),
  });
  if (error) throw new Error(`Could not give XP: ${error.message}`);
}

async function setLeagueTier(testLearner: TestLearner, leagueTier: number) {
  const { error } = await adminClient.from("learner_stats").upsert({ user_id: testLearner.userId, league_tier: leagueTier });
  if (error) throw new Error(`Could not set tier: ${error.message}`);
}

async function readLeagueTier(testLearner: TestLearner) {
  const { data } = await adminClient.from("learner_stats").select("league_tier").eq("user_id", testLearner.userId).single();
  return data?.league_tier;
}

async function getMyLeague(testLearner: TestLearner) {
  const { data, error } = await testLearner.client.rpc("get_my_league");
  if (error) throw new Error(`get_my_league failed: ${error.message}`);
  return data as unknown as LeagueReply;
}

async function closeFinishedLeagues() {
  const { error } = await adminClient.rpc("close_finished_leagues");
  if (error) throw new Error(`close_finished_leagues failed: ${error.message}`);
}

/** Noon on a Wednesday in a past fixture week, so each test owns its cohorts. */
function fixtureWeekMoment(mondayIsoDate: string) {
  return new Date(`${mondayIsoDate}T12:00:00Z`);
}

afterAll(async () => {
  await Promise.all(testLearners.map(deleteTestLearner));
});

describe("leagues", () => {
  it("refuses guests and keeps cohort tables and the rollover away from learners", async () => {
    const anonClient = createAnonClient();
    expect((await anonClient.rpc("get_my_league")).error?.code).toBe("42501");
    expect((await anonClient.rpc("close_finished_leagues")).error).not.toBeNull();

    const learner = await newLearner();
    expect((await learner.client.from("league_memberships").select("*")).error?.code).toBe("42501");
    expect((await learner.client.from("league_cohorts").select("*")).error?.code).toBe("42501");
    expect((await learner.client.rpc("close_finished_leagues")).error).not.toBeNull();
  });

  it("puts a learner in a Copper cohort with their first XP of the week", async () => {
    const learner = await newLearner("Grace Hopper");
    const beforeXp = await getMyLeague(learner);
    expect(beforeXp).toMatchObject({ tier: 1, weekly_xp: 0, rank: null, leaderboard: [], last_week: null, is_opted_out: false });

    const { error } = await learner.client.rpc("complete_node", { target_node_id: "introduction-to-python/introduction-to-programming" });
    expect(error).toBeNull();

    const afterXp = await getMyLeague(learner);
    expect(afterXp.weekly_xp).toBe(10);
    expect(afterXp.rank).toBeGreaterThan(0);
    const myEntry = afterXp.leaderboard.find((leaderboardEntry) => leaderboardEntry.is_me);
    expect(myEntry).toEqual({ rank: afterXp.rank, display_name: "Grace Hopper", weekly_xp: 10, is_me: true });
  });

  it("shows other learners only a shortened name and weekly XP", async () => {
    const viewer = await newLearner();
    const otherLearner = await newLearner("Ada Lovelace");
    const now = new Date();
    await giveXp(otherLearner, 30, now);
    await giveXp(viewer, 10, now);

    const { leaderboard } = await getMyLeague(viewer);
    const otherEntry = leaderboard.find((leaderboardEntry) => leaderboardEntry.display_name === "Ada L.");
    expect(otherEntry).toMatchObject({ weekly_xp: 30, is_me: false });
    expect(Object.keys(otherEntry ?? {}).sort()).toEqual(["display_name", "is_me", "rank", "weekly_xp"]);
    expect(leaderboard.some((leaderboardEntry) => leaderboardEntry.display_name === "Ada Lovelace")).toBe(false);
  });

  it("never places opted-out learners, and removes learners who opt out mid-week", async () => {
    const viewer = await newLearner();
    const optedOutLearner = await newLearner("Opted Out");
    const leavingLearner = await newLearner("Leaving Soon");
    await adminClient.from("profiles").update({ is_league_opt_out: true }).eq("id", optedOutLearner.userId);

    const now = new Date();
    await giveXp(viewer, 10, now);
    await giveXp(optedOutLearner, 50, now);
    await giveXp(leavingLearner, 40, now);

    const optedOutLeague = await getMyLeague(optedOutLearner);
    expect(optedOutLeague).toMatchObject({ is_opted_out: true, rank: null, leaderboard: [], weekly_xp: 50 });
    expect((await getMyLeague(viewer)).leaderboard.map((leaderboardEntry) => leaderboardEntry.display_name)).toContain("Leaving S.");

    const { error } = await leavingLearner.client.from("profiles").update({ is_league_opt_out: true }).eq("id", leavingLearner.userId);
    expect(error).toBeNull();
    const shownNames = (await getMyLeague(viewer)).leaderboard.map((leaderboardEntry) => leaderboardEntry.display_name);
    expect(shownNames).not.toContain("Leaving S.");
    expect(shownNames).not.toContain("Opted O.");

    const { count } = await adminClient
      .from("league_memberships")
      .select("*", { count: "exact", head: true })
      .in("user_id", [optedOutLearner.userId, leavingLearner.userId]);
    expect(count).toBe(0);
  });

  it("starts a new cohort once one holds 30 learners", async () => {
    const fixtureLearners = await newLearners(31);
    const weekMoment = fixtureWeekMoment("2025-01-08");
    for (const fixtureLearner of fixtureLearners) await giveXp(fixtureLearner, 10, weekMoment);

    const { data } = await adminClient
      .from("league_memberships")
      .select("cohort_id")
      .eq("week_start", "2025-01-06")
      .in("user_id", fixtureLearners.map((fixtureLearner) => fixtureLearner.userId));
    const cohortSizes = Object.values(
      (data ?? []).reduce<Record<number, number>>((sizesByCohort, membership) => {
        sizesByCohort[membership.cohort_id] = (sizesByCohort[membership.cohort_id] ?? 0) + 1;
        return sizesByCohort;
      }, {}),
    ).sort((firstSize, secondSize) => secondSize - firstSize);
    expect(cohortSizes).toEqual([30, 1]);
  });

  it("promotes the top 7 and demotes the bottom 5 when a fixture week closes, once", async () => {
    const fixtureLearners = await newLearners(13);
    await Promise.all(fixtureLearners.map((fixtureLearner) => setLeagueTier(fixtureLearner, 3)));
    const weekMoment = fixtureWeekMoment("2025-02-05");
    // Learner i earns (13 - i) * 5 XP, so index 0 ranks first.
    for (const [learnerIndex, fixtureLearner] of fixtureLearners.entries()) {
      await giveXp(fixtureLearner, (13 - learnerIndex) * 5, weekMoment);
    }

    await closeFinishedLeagues();
    const tiersAfterClose = await Promise.all(fixtureLearners.map(readLeagueTier));
    expect(tiersAfterClose).toEqual([4, 4, 4, 4, 4, 4, 4, 3, 2, 2, 2, 2, 2]);

    const { data: memberships } = await adminClient
      .from("league_memberships")
      .select("user_id, final_rank, final_xp, outcome")
      .eq("user_id", fixtureLearners[7].userId)
      .single();
    expect(memberships).toMatchObject({ final_rank: 8, final_xp: 30, outcome: "stayed" });

    await closeFinishedLeagues();
    expect(await Promise.all(fixtureLearners.map(readLeagueTier))).toEqual(tiersAfterClose);
  });

  it("never demotes from Copper or promotes past Palladium", async () => {
    const copperLearners = await newLearners(8);
    const palladiumLearners = await newLearners(8);
    await Promise.all(palladiumLearners.map((palladiumLearner) => setLeagueTier(palladiumLearner, 7)));
    const weekMoment = fixtureWeekMoment("2025-03-05");
    for (const [learnerIndex, fixtureLearner] of [...copperLearners, ...palladiumLearners].entries()) {
      await giveXp(fixtureLearner, (learnerIndex % 8) + 1, weekMoment);
    }

    await closeFinishedLeagues();
    expect(await Promise.all(copperLearners.map(readLeagueTier))).toEqual([1, 2, 2, 2, 2, 2, 2, 2]);
    expect(await Promise.all(palladiumLearners.map(readLeagueTier))).toEqual([6, 6, 6, 6, 6, 7, 7, 7]);
  });

  it("reports last week's result once it has closed", async () => {
    const learner = await newLearner();
    const lastWeekMoment = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    await giveXp(learner, 20, lastWeekMoment);
    expect((await getMyLeague(learner)).last_week).toBeNull();

    await closeFinishedLeagues();
    const league = await getMyLeague(learner);
    expect(league.tier).toBe(2);
    expect(league.last_week).toMatchObject({ tier: 1, outcome: "promoted" });
  });
});
