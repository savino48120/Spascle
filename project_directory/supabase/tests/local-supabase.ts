import { execFileSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

interface LocalSupabaseKeys {
  API_URL: string;
  PUBLISHABLE_KEY: string;
  SECRET_KEY: string;
}

/** Reads the local stack's URL and keys from the CLI, so no secret is stored in the repo. */
function readLocalSupabaseKeys(): LocalSupabaseKeys {
  const statusOutput = execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(statusOutput.slice(statusOutput.indexOf("{"))) as LocalSupabaseKeys;
}

const localKeys = readLocalSupabaseKeys();
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };

/** Privileged client for test setup only. Never use this pattern in app code. */
export const adminClient = createClient<Database>(localKeys.API_URL, localKeys.SECRET_KEY, clientOptions);

export function createAnonClient(): SupabaseClient<Database> {
  return createClient<Database>(localKeys.API_URL, localKeys.PUBLISHABLE_KEY, clientOptions);
}

export interface TestLearner {
  userId: string;
  client: SupabaseClient<Database>;
}

/**
 * Creates a confirmed user with the given sign-up metadata and a client signed in as them.
 *
 * @param metadata - Raw sign-up metadata, as a browser could send it.
 */
export async function createTestLearner(metadata: Record<string, unknown> = {}): Promise<TestLearner> {
  const email = `learner-${crypto.randomUUID()}@example.test`;
  const password = "lattice42-test";
  const { data, error } = await adminClient.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: metadata });
  if (error || !data.user) throw new Error(`Could not create test user: ${error?.message}`);

  const client = createAnonClient();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw new Error(`Could not sign in test user: ${signInError.message}`);
  return { userId: data.user.id, client };
}

export async function deleteTestLearner(testLearner: TestLearner) {
  await adminClient.auth.admin.deleteUser(testLearner.userId);
}
