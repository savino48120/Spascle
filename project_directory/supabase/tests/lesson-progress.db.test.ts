import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listCourseCatalogueNodes } from "@/lib/course-catalogue";
import { adminClient, createAnonClient, createTestLearner, deleteTestLearner, type TestLearner } from "./local-supabase";

const publishedNodeIds = listCourseCatalogueNodes()
  .filter((catalogueNode) => catalogueNode.isPublished)
  .map((catalogueNode) => catalogueNode.id);
const unpublishedNodeId = listCourseCatalogueNodes().find((catalogueNode) => !catalogueNode.isPublished)?.id ?? "";

let learnerA: TestLearner;
let learnerB: TestLearner;
const extraLearners: TestLearner[] = [];

async function completeNode(testLearner: TestLearner, nodeId: string) {
  const { data, error } = await testLearner.client.rpc("complete_node", { target_node_id: nodeId });
  if (error) throw new Error(`complete_node failed: ${error.message}`);
  return (data as { status: string }).status;
}

async function readCompletedNodeIds(testLearner: TestLearner) {
  const { data } = await testLearner.client.from("lesson_progress").select("node_id").order("completed_at");
  return (data ?? []).map((progressRow) => progressRow.node_id);
}

beforeAll(async () => {
  const { count } = await adminClient.from("course_nodes").select("id", { count: "exact", head: true }).eq("is_published", true);
  if (count !== publishedNodeIds.length) {
    throw new Error("course_nodes is out of date: load supabase/seeds/course_nodes.sql (`npm run db:reset` does it).");
  }
  learnerA = await createTestLearner({ display_name: "Ada" });
  learnerB = await createTestLearner({ display_name: "Grace" });
});

afterAll(async () => {
  await Promise.all([learnerA, learnerB, ...extraLearners].filter(Boolean).map(deleteTestLearner));
});

describe("complete_node", () => {
  it("rejects signed-out visitors", async () => {
    const { data, error } = await createAnonClient().rpc("complete_node", { target_node_id: publishedNodeIds[0] });
    expect(data).toBeNull();
    expect(error?.code).toBe("42501");
  });

  it("records the first node once, however often it is called", async () => {
    expect(await completeNode(learnerA, publishedNodeIds[0])).toBe("completed");
    expect(await completeNode(learnerA, publishedNodeIds[0])).toBe("already_completed");
    expect(await readCompletedNodeIds(learnerA)).toEqual([publishedNodeIds[0]]);
  });

  it("rejects unknown and unpublished nodes", async () => {
    expect(await completeNode(learnerA, "no-such-module/no-such-lesson")).toBe("unknown_node");
    expect(await completeNode(learnerA, unpublishedNodeId)).toBe("unknown_node");
    expect(await completeNode(learnerA, "'; drop table public.lesson_progress; --")).toBe("unknown_node");
  });

  it("rejects a node whose earlier steps are not complete", async () => {
    expect(await completeNode(learnerA, publishedNodeIds[2])).toBe("locked");
    expect(await completeNode(learnerB, publishedNodeIds[1])).toBe("locked");
    expect(await readCompletedNodeIds(learnerA)).toEqual([publishedNodeIds[0]]);
  });

  it("accepts nodes in roadmap order", async () => {
    expect(await completeNode(learnerA, publishedNodeIds[1])).toBe("completed");
    expect(await completeNode(learnerA, publishedNodeIds[2])).toBe("completed");
    expect(await readCompletedNodeIds(learnerA)).toEqual(publishedNodeIds.slice(0, 3));
  });

  it("allows at most 10 new completions a minute", async () => {
    const fastLearner = await createTestLearner();
    extraLearners.push(fastLearner);
    for (const nodeId of publishedNodeIds.slice(0, 10)) expect(await completeNode(fastLearner, nodeId)).toBe("completed");
    expect(await completeNode(fastLearner, publishedNodeIds[10])).toBe("rate_limited");
    expect(await completeNode(fastLearner, publishedNodeIds[0])).toBe("already_completed");
  });
});

describe("lesson_progress RLS", () => {
  it("lets a learner read only their own progress", async () => {
    expect(await readCompletedNodeIds(learnerB)).toEqual([]);
    const { data } = await learnerB.client.from("lesson_progress").select("node_id").eq("user_id", learnerA.userId);
    expect(data).toEqual([]);
  });

  it("hides all progress from signed-out visitors", async () => {
    const { data, error } = await createAnonClient().from("lesson_progress").select("node_id");
    expect(data ?? []).toEqual([]);
    expect(error?.code ?? "42501").toBe("42501");
  });

  it("refuses direct writes", async () => {
    const { error: insertError } = await learnerB.client
      .from("lesson_progress")
      .insert({ user_id: learnerB.userId, node_id: publishedNodeIds[5] });
    expect(insertError?.code).toBe("42501");

    const { error: updateError } = await learnerA.client
      .from("lesson_progress")
      .update({ completed_at: "2020-01-01T00:00:00Z" })
      .eq("user_id", learnerA.userId);
    expect(updateError?.code).toBe("42501");

    const { error: deleteError } = await learnerA.client.from("lesson_progress").delete().eq("user_id", learnerA.userId);
    expect(deleteError?.code).toBe("42501");
    expect(await readCompletedNodeIds(learnerA)).toHaveLength(3);
  });

  it("keeps the catalogue private to the database", async () => {
    const { error } = await learnerA.client.from("course_nodes").select("id");
    expect(error?.code).toBe("42501");
    const { error: writeError } = await learnerA.client.from("course_nodes").update({ is_published: true }).eq("id", unpublishedNodeId);
    expect(writeError?.code).toBe("42501");
  });

  it("deletes progress with the auth user", async () => {
    const shortLivedLearner = await createTestLearner();
    expect(await completeNode(shortLivedLearner, publishedNodeIds[0])).toBe("completed");
    await deleteTestLearner(shortLivedLearner);
    const { data } = await adminClient.from("lesson_progress").select("node_id").eq("user_id", shortLivedLearner.userId);
    expect(data).toEqual([]);
  });
});
