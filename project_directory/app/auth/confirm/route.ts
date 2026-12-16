import { type NextRequest, NextResponse } from "next/server";
import { getSafeRedirectPath } from "@/lib/auth/redirect";
import { ROUTES } from "@/lib/constants/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { emailOtpTypeSchema } from "@/lib/validations/auth";

/**
 * Verifies the token hash from a confirmation, magic-link or recovery email,
 * which signs the user in, then redirects to `next` (allow-listed). Invalid or
 * expired links go to the sign-in page with an explanation.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const otpType = emailOtpTypeSchema.safeParse(searchParams.get("type"));
  const failureUrl = new URL(`${ROUTES.signIn}?error=link-invalid`, request.url);

  if (!tokenHash || tokenHash.length > 512 || !otpType.success) return NextResponse.redirect(failureUrl);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.redirect(failureUrl);

  const { error } = await supabase.auth.verifyOtp({ type: otpType.data, token_hash: tokenHash });
  if (error) {
    console.error("[auth] Email link verification failed:", error.code ?? error.name);
    return NextResponse.redirect(failureUrl);
  }

  return NextResponse.redirect(new URL(getSafeRedirectPath(searchParams.get("next")), request.url));
}
