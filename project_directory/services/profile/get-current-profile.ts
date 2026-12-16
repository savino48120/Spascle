import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/services/auth/get-current-user";

export interface LearnerProfile {
  userId: string;
  email: string | null;
  displayName: string;
  timeZone: string;
}

/**
 * The signed-in learner's profile (RLS limits the query to their own row).
 * Memoised per request.
 *
 * @returns The profile, or `null` when signed out. Falls back to a generic name if the row can't be read.
 */
export const getCurrentProfile = cache(async (): Promise<LearnerProfile | null> => {
  const currentUser = await getCurrentUser();
  if (!currentUser) return null;

  const fallbackProfile: LearnerProfile = { userId: currentUser.id, email: currentUser.email, displayName: "Learner", timeZone: "UTC" };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return fallbackProfile;

  const { data: profileRow, error } = await supabase
    .from("profiles")
    .select("display_name, time_zone")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error || !profileRow) {
    console.error("[profile] Could not load the profile:", error?.code ?? "row missing");
    return fallbackProfile;
  }
  return { ...fallbackProfile, displayName: profileRow.display_name, timeZone: profileRow.time_zone };
});
