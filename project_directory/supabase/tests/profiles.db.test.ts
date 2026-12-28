import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient, createAnonClient, createTestLearner, deleteTestLearner, type TestLearner } from "./local-supabase";

let learnerA: TestLearner;
let learnerB: TestLearner;

beforeAll(async () => {
  learnerA = await createTestLearner({ display_name: "  Ada Lovelace  ", time_zone: "Europe/London" });
  learnerB = await createTestLearner({ display_name: "Grace", time_zone: "America/New_York" });
});

afterAll(async () => {
  await Promise.all([learnerA, learnerB].filter(Boolean).map(deleteTestLearner));
});

describe("handle_new_user", () => {
  it("creates a profile from sanitised sign-up metadata", async () => {
    const { data } = await learnerA.client.from("profiles").select("display_name, time_zone, scientific_context").single();
    expect(data).toEqual({ display_name: "Ada Lovelace", time_zone: "Europe/London", scientific_context: "materials-science" });
  });

  it("falls back to safe defaults for bad metadata", async () => {
    const badLearner = await createTestLearner({ display_name: "x", time_zone: "Not/AZone" });
    const { data } = await badLearner.client.from("profiles").select("display_name, time_zone").single();
    expect(data).toEqual({ display_name: "Learner", time_zone: "UTC" });

    const longNameLearner = await createTestLearner({ display_name: "y".repeat(80) });
    const { data: longNameProfile } = await longNameLearner.client.from("profiles").select("display_name").single();
    expect(longNameProfile?.display_name).toHaveLength(32);

    await Promise.all([deleteTestLearner(badLearner), deleteTestLearner(longNameLearner)]);
  });

  it("uses the provider's name for Google and GitHub sign-ins", async () => {
    const googleLearner = await createTestLearner({ full_name: " Rosalind Franklin ", name: "Rosalind" });
    const githubLearner = await createTestLearner({ user_name: "dmendeleev", name: "  " });
    const { data: googleProfile } = await googleLearner.client.from("profiles").select("display_name").single();
    const { data: githubProfile } = await githubLearner.client.from("profiles").select("display_name").single();
    expect(googleProfile?.display_name).toBe("Rosalind Franklin");
    expect(githubProfile?.display_name).toBe("dmendeleev");

    await Promise.all([deleteTestLearner(googleLearner), deleteTestLearner(githubLearner)]);
  });

  it("deletes the profile with the auth user", async () => {
    const shortLivedLearner = await createTestLearner();
    await deleteTestLearner(shortLivedLearner);
    const { data } = await adminClient.from("profiles").select("id").eq("id", shortLivedLearner.userId);
    expect(data).toEqual([]);
  });
});

describe("profiles RLS", () => {
  it("lets a learner read only their own profile", async () => {
    const { data } = await learnerA.client.from("profiles").select("id");
    expect(data).toEqual([{ id: learnerA.userId }]);

    const { data: otherProfile } = await learnerA.client.from("profiles").select("id").eq("id", learnerB.userId);
    expect(otherProfile).toEqual([]);
  });

  it("hides every profile from signed-out visitors", async () => {
    const { data, error } = await createAnonClient().from("profiles").select("id");
    expect(data ?? []).toEqual([]);
    expect(error?.code ?? "42501").toBe("42501");
  });

  it("lets a learner update their own editable fields", async () => {
    const { error } = await learnerA.client
      .from("profiles")
      .update({ display_name: "Ada", time_zone: "Africa/Accra", scientific_context: "chemistry" })
      .eq("id", learnerA.userId);
    expect(error).toBeNull();
    const { data } = await learnerA.client.from("profiles").select("display_name, time_zone, scientific_context").single();
    expect(data).toEqual({ display_name: "Ada", time_zone: "Africa/Accra", scientific_context: "chemistry" });
  });

  it("silently matches no rows when a learner updates someone else's profile", async () => {
    const { data } = await learnerA.client.from("profiles").update({ display_name: "Hacked" }).eq("id", learnerB.userId).select();
    expect(data).toEqual([]);
    const { data: untouched } = await adminClient.from("profiles").select("display_name").eq("id", learnerB.userId).single();
    expect(untouched?.display_name).toBe("Grace");
  });

  it("rejects changes to protected columns", async () => {
    const { error } = await learnerA.client.from("profiles").update({ created_at: "2000-01-01T00:00:00Z" }).eq("id", learnerA.userId);
    expect(error?.code).toBe("42501");
  });

  it("rejects inserts and deletes from learners", async () => {
    const { error: insertError } = await learnerA.client.from("profiles").insert({ id: learnerA.userId, display_name: "Copy" });
    expect(insertError?.code).toBe("42501");
    const { error: deleteError } = await learnerA.client.from("profiles").delete().eq("id", learnerA.userId);
    expect(deleteError?.code).toBe("42501");
  });

  it("validates time zones and the display name length", async () => {
    const { error: zoneError } = await learnerA.client.from("profiles").update({ time_zone: "Mars/Olympus" }).eq("id", learnerA.userId);
    expect(zoneError?.code).toBe("23514");
    const { error: nameError } = await learnerA.client.from("profiles").update({ display_name: "A" }).eq("id", learnerA.userId);
    expect(nameError?.code).toBe("23514");
  });
});
