import { type NextRequest, NextResponse } from "next/server";
import { getSafeRedirectPath } from "@/lib/auth/redirect";
import { ROUTES } from "@/lib/constants/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Finishes Google or GitHub sign-in: exchanges the one-time code for a
 * session (PKCE; the verifier cookie was set by `signInWithOAuth`), then
 * redirects to `next` (allow-listed). A cancelled consent screen or a bad
 * code goes back to the sign-in page with an explanation.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const authCode = searchParams.get("code");
  const failureUrl = new URL(`${ROUTES.signIn}?error=oauth-failed`, request.url);

  if (!authCode || authCode.length > 512) return NextResponse.redirect(failureUrl);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.redirect(failureUrl);

  const { error } = await supabase.auth.exchangeCodeForSession(authCode);
  if (error) {
    console.error("[auth] OAuth code exchange failed:", error.code ?? error.name);
    return NextResponse.redirect(failureUrl);
  }

  return NextResponse.redirect(new URL(getSafeRedirectPath(searchParams.get("next")), request.url));
}
