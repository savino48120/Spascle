import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string | null;
}

/**
 * The signed-in user, verified from the JWT with `getClaims()` (never
 * `getSession()` alone). Memoised per request.
 *
 * @returns The user, or `null` when signed out or Supabase is not configured.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getClaims();
  if (error) {
    console.error("[auth] Could not verify the session:", error.code ?? error.name);
    return null;
  }
  if (!data) return null;
  return { id: data.claims.sub, email: typeof data.claims.email === "string" ? data.claims.email : null };
});
