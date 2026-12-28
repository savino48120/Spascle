"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { AuthFormError, AuthFormState } from "@/lib/auth/form-state";
import { ROUTES } from "@/lib/constants/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteAccountSchema, profileSettingsSchema, scientificContextSchema } from "@/lib/validations/profile";
import { getCurrentUser } from "@/services/auth/get-current-user";

/*
 * Profile Server Actions. Each one is a public endpoint: input is validated
 * here, the user is verified with `getClaims()`, and RLS plus column grants
 * limit writes to the learner's own editable profile columns.
 */

const SIGNED_OUT: AuthFormState = { status: "error", message: "Your session has ended. Sign in again to change your profile." };
const UNEXPECTED: AuthFormError = { status: "error", message: "Something went wrong. Please try again." };

function revalidateProfilePages() {
  revalidatePath(ROUTES.profile);
  revalidatePath(ROUTES.journey);
  revalidatePath(ROUTES.quests);
}

/** Saves the display name, time zone, default scientific field and league choice. */
export async function updateProfile(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const submittedFields = {
    displayName: formData.get("displayName") ?? undefined,
    timeZone: formData.get("timeZone") ?? undefined,
    scientificContext: formData.get("scientificContext") ?? undefined,
    isLeagueOptOut: formData.get("isLeagueOptOut") ?? undefined,
  };
  const parsedForm = profileSettingsSchema.safeParse(submittedFields);
  if (!parsedForm.success) {
    return {
      status: "error",
      fieldErrors: z.flattenError(parsedForm.error).fieldErrors,
      fields: { displayName: String(submittedFields.displayName ?? "") },
    };
  }

  const currentUser = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!currentUser || !supabase) return SIGNED_OUT;

  const { displayName, timeZone, scientificContext, isLeagueOptOut } = parsedForm.data;
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName, time_zone: timeZone, scientific_context: scientificContext, is_league_opt_out: isLeagueOptOut })
    .eq("id", currentUser.id);
  if (error) {
    // check_violation: prepare_profile_row() didn't recognise the time zone.
    if (error.code === "23514") return { status: "error", fieldErrors: { timeZone: ["Choose a time zone from the list."] }, fields: { displayName } };
    console.error("[profile] update failed:", error.code);
    return { ...UNEXPECTED, fields: { displayName } };
  }

  revalidateProfilePages();
  return { status: "success", message: "Your profile is saved." };
}

/**
 * Saves the header's default scientific field to the account, so it follows
 * the learner to other devices. Guests keep it on their device only.
 *
 * @param scientificContext - A scientific context slug.
 * @returns Whether it was saved to the account.
 */
export async function saveScientificContext(scientificContext: unknown): Promise<boolean> {
  const parsedContext = scientificContextSchema.safeParse(scientificContext);
  if (!parsedContext.success) return false;
  const currentUser = await getCurrentUser();
  if (!currentUser) return false;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;

  const { error } = await supabase.from("profiles").update({ scientific_context: parsedContext.data }).eq("id", currentUser.id);
  if (error) {
    console.error("[profile] Could not save the scientific context:", error.code);
    return false;
  }
  return true;
}

/**
 * Permanently deletes the signed-in learner's account and all their data
 * (`delete_my_account()`, which cascades), clears the session cookies and
 * returns to sign-in. Needs the confirmation word.
 */
export async function deleteAccount(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsedForm = deleteAccountSchema.safeParse({ confirmation: formData.get("confirmation") ?? undefined });
  if (!parsedForm.success) return { status: "error", fieldErrors: z.flattenError(parsedForm.error).fieldErrors };

  const currentUser = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!currentUser || !supabase) return SIGNED_OUT;

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("[profile] delete_my_account failed:", error.code);
    return UNEXPECTED;
  }

  // The user no longer exists, so only the local cookies need clearing.
  await supabase.auth.signOut({ scope: "local" });
  redirect(`${ROUTES.signIn}?account=deleted`);
}
