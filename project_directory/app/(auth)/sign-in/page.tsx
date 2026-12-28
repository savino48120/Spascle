import { CircleAlert, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ContinueAsGuest } from "@/components/auth/continue-as-guest";
import { LegalConsentNote } from "@/components/legal/legal-consent-note";
import { OAuthSignIn } from "@/components/auth/oauth-sign-in";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getSafeRedirectPath } from "@/lib/auth/redirect";
import { ROUTES } from "@/lib/constants/routes";
import { getCurrentUser } from "@/services/auth/get-current-user";

const SIGN_IN_ERRORS: Record<string, { title: string; description: string }> = {
  "link-invalid": {
    title: "That link didn't work",
    description: "It may have expired or already been used. Sign in, or request a new link.",
  },
  "oauth-failed": {
    title: "We couldn't sign you in",
    description: "Sign-in was cancelled or didn't finish. Please try again, or use your email instead.",
  },
};

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to SPASCLE to keep your learning progress, XP and streaks.",
  alternates: { canonical: ROUTES.signIn },
};

async function SignInContent({ searchParams }: PageProps<"/sign-in">) {
  const { next, error, account } = await searchParams;
  const nextPath = typeof next === "string" ? getSafeRedirectPath(next) : undefined;
  if (await getCurrentUser()) redirect(nextPath ?? ROUTES.journey);
  const signInError = typeof error === "string" ? SIGN_IN_ERRORS[error] : undefined;

  return (
    <>
      {account === "deleted" && (
        <Alert tone="success" role="status">
          <CircleCheck aria-hidden />
          <AlertTitle>Your account is deleted</AlertTitle>
          <AlertDescription>Your progress, XP and profile have been removed. You can keep learning as a guest.</AlertDescription>
        </Alert>
      )}
      {signInError && (
        <Alert tone="error" role="alert">
          <CircleAlert aria-hidden />
          <AlertTitle>{signInError.title}</AlertTitle>
          <AlertDescription>{signInError.description}</AlertDescription>
        </Alert>
      )}
      <OAuthSignIn nextPath={nextPath} />
      <SignInForm nextPath={nextPath} />
    </>
  );
}

/** Sign-in page, and the site's entry point: `/` redirects here (next.config.ts). */
export default function SignInPage(props: PageProps<"/sign-in">) {
  return (
    <AuthCard
      title="Welcome to SPASCLE"
      description="Sign in to pick up your journey where you left off, or start learning straight away."
      footer={
        <div className="flex flex-col gap-2">
          <p>
            New to SPASCLE?{" "}
            <Link href={ROUTES.signUp} className="font-semibold text-on-primary underline underline-offset-4 hover:text-secondary">
              Create an account
            </Link>
          </p>
          <p>
            <Link href={ROUTES.about} className="text-on-primary underline underline-offset-4 hover:text-secondary">
              What is SPASCLE?
            </Link>
          </p>
        </div>
      }
    >
      <Suspense fallback={<div className="h-72" aria-hidden />}>
        <SignInContent {...props} />
      </Suspense>
      <ContinueAsGuest />
      <LegalConsentNote />
    </AuthCard>
  );
}
