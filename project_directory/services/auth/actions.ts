"use server";

import type { AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { AuthFormError, AuthFormState } from "@/lib/auth/form-state";
import { oauthProviderSchema } from "@/lib/auth/oauth-providers";
import { getSafeRedirectPath } from "@/lib/auth/redirect";
import { ROUTES } from "@/lib/constants/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { emailOnlySchema, resetPasswordSchema, signInSchema, signUpSchema } from "@/lib/validations/auth";
import { getCurrentUser } from "./get-current-user";

/*
 * Auth Server Actions. Each one is a public endpoint: input is validated with
 * Zod here, whatever the form did. Messages never reveal whether an email has
 * an account. Supabase Auth applies the rate limits in supabase/config.jsonc.
 */

const ACCOUNTS_UNAVAILABLE: AuthFormState = { status: "error", message: "Accounts aren't available right now. Please try again later." };
const RATE_LIMITED: AuthFormState = { status: "error", message: "Too many attempts. Please wait a minute and try again." };

function readFormFields(formData: FormData, fieldNames: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(fieldNames.map((fieldName) => [fieldName, formData.get(fieldName) ?? undefined]));
}

function toFieldErrors(validationError: z.ZodError, fields?: AuthFormError["fields"]): AuthFormError {
  return { status: "error", fieldErrors: z.flattenError(validationError).fieldErrors, fields };
}

function readEmail(formData: FormData) {
  return String(formData.get("email") ?? "");
}

function isRateLimited(authError: AuthError) {
  return authError.status === 429 || authError.code?.startsWith("over_") === true;
}

function toUnexpectedError(action: string, authError: AuthError): AuthFormError {
  console.error(`[auth] ${action} failed:`, authError.code ?? authError.name, authError.status);
  return { status: "error", message: "Something went wrong. Please try again." };
}

/** Creates an account; Supabase emails a confirmation link (supabase/templates/confirmation.html). */
export async function signUp(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsedForm = signUpSchema.safeParse(readFormFields(formData, ["displayName", "email", "password", "timeZone"]));
  if (!parsedForm.success) {
    return toFieldErrors(parsedForm.error, { displayName: String(formData.get("displayName") ?? ""), email: readEmail(formData) });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return ACCOUNTS_UNAVAILABLE;

  const { displayName, email, password, timeZone } = parsedForm.data;
  const { error } = await supabase.auth.signUp({
    email,
    password,
    // Untrusted metadata: handle_new_user() re-validates both values.
    options: { data: { display_name: displayName, time_zone: timeZone } },
  });

  if (error) {
    if (isRateLimited(error)) return RATE_LIMITED;
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: ["Choose a stronger password."] }, fields: { displayName, email } };
    }
    if (error.code !== "user_already_exists" && error.code !== "email_exists") return toUnexpectedError("Sign-up", error);
  }

  return { status: "success", message: `We sent a confirmation link to ${email}. Open it to finish creating your account.` };
}

/** Signs in with email and password, then returns to `next` if it is a safe internal path. */
export async function signInWithPassword(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsedForm = signInSchema.safeParse(readFormFields(formData, ["email", "password"]));
  if (!parsedForm.success) return toFieldErrors(parsedForm.error, { email: readEmail(formData) });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return ACCOUNTS_UNAVAILABLE;

  const { email, password } = parsedForm.data;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (isRateLimited(error)) return RATE_LIMITED;
    if (error.code === "invalid_credentials") return { status: "error", message: "Email or password is incorrect.", fields: { email } };
    if (error.code === "email_not_confirmed") {
      return { status: "error", message: "Please confirm your email first. Check your inbox for the link.", fields: { email } };
    }
    return { ...toUnexpectedError("Sign-in", error), fields: { email } };
  }

  redirect(getSafeRedirectPath(formData.get("next")));
}

/**
 * Starts Google or GitHub sign-in: asks Supabase for the provider's consent
 * URL and sends the browser there. The provider returns to `/auth/callback`,
 * which finishes the sign-in. New accounts are created on first sign-in.
 */
export async function signInWithOAuth(formData: FormData): Promise<void> {
  const nextPath = getSafeRedirectPath(formData.get("next"));
  const failurePath = `${ROUTES.signIn}?error=oauth-failed`;
  const parsedProvider = oauthProviderSchema.safeParse(formData.get("provider"));
  if (!parsedProvider.success) redirect(failurePath);

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(failurePath);

  // Next.js rejects Server Action calls whose Origin doesn't match the host, so this is the site's own origin.
  const siteOrigin = (await headers()).get("origin");
  if (!siteOrigin) redirect(failurePath);

  const callbackUrl = new URL(ROUTES.authCallback, siteOrigin);
  callbackUrl.searchParams.set("next", nextPath);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: parsedProvider.data,
    options: { redirectTo: callbackUrl.toString() },
  });
  if (error || !data.url) {
    if (error) console.error("[auth] OAuth start failed:", error.code ?? error.name, error.status);
    redirect(failurePath);
  }
  redirect(data.url);
}

/** Emails a one-time sign-in link to an existing account. Never creates accounts. */
export async function sendMagicLink(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsedForm = emailOnlySchema.safeParse(readFormFields(formData, ["email"]));
  if (!parsedForm.success) return toFieldErrors(parsedForm.error, { email: readEmail(formData) });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return ACCOUNTS_UNAVAILABLE;

  const { email } = parsedForm.data;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (error && isRateLimited(error)) return RATE_LIMITED;
  // Unknown emails also error here; the response stays the same so it can't be used to find accounts.
  if (error && error.code !== "otp_disabled" && error.code !== "user_not_found") return toUnexpectedError("Magic link", error);

  return { status: "success", message: `If ${email} has an account, a sign-in link is on its way.` };
}

/** Emails a password-reset link (supabase/templates/recovery.html). */
export async function requestPasswordReset(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsedForm = emailOnlySchema.safeParse(readFormFields(formData, ["email"]));
  if (!parsedForm.success) return toFieldErrors(parsedForm.error, { email: readEmail(formData) });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return ACCOUNTS_UNAVAILABLE;

  const { email } = parsedForm.data;
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) {
    if (isRateLimited(error)) return RATE_LIMITED;
    return toUnexpectedError("Password reset request", error);
  }
  return { status: "success", message: `If ${email} has an account, a reset link is on its way.` };
}

/** Sets a new password for the signed-in user (reached from the recovery link). */
export async function updatePassword(_previousState: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsedForm = resetPasswordSchema.safeParse(readFormFields(formData, ["password", "confirmPassword"]));
  if (!parsedForm.success) return toFieldErrors(parsedForm.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return ACCOUNTS_UNAVAILABLE;
  if (!(await getCurrentUser())) {
    return { status: "error", message: "Your reset link has expired. Request a new one to continue." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsedForm.data.password });
  if (error) {
    if (isRateLimited(error)) return RATE_LIMITED;
    if (error.code === "same_password") return { status: "error", fieldErrors: { password: ["Choose a password you haven't used before."] } };
    if (error.code === "weak_password") return { status: "error", fieldErrors: { password: ["Choose a stronger password."] } };
    if (error.code === "reauthentication_needed") {
      return { status: "error", message: "For your security, request a new reset link and use it straight away." };
    }
    return toUnexpectedError("Password update", error);
  }

  redirect(ROUTES.journey);
}

/** Signs the user out on this device and returns to the sign-in page. */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) console.error("[auth] Sign-out failed:", error.code ?? error.name);
  }
  redirect(ROUTES.signIn);
}
