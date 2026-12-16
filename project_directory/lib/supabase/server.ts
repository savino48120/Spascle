import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSupabaseConfig } from "@/lib/env";
import type { Database } from "@/types/database.types";

/**
 * Creates a user-scoped Supabase client for Server Components, Server Actions
 * and Route Handlers. Create one per request; never share it across requests.
 *
 * @returns The client, or `null` when Supabase is not configured (guest mode).
 */
export async function createSupabaseServerClient() {
  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig) return null;

  const cookieStore = await cookies();
  // The client reads the clock while loading the session; this keeps that read at request time (cacheComponents).
  await connection();
  return createServerClient<Database>(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Components can't set cookies. proxy.ts refreshes the session on every request, so this is safe to skip.
        }
      },
    },
  });
}
