import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ContinueAsGuest } from "@/components/auth/continue-as-guest";
import { LegalConsentNote } from "@/components/legal/legal-consent-note";
import { OAuthSignIn } from "@/components/auth/oauth-sign-in";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { ROUTES } from "@/lib/constants/routes";
import { getCurrentUser } from "@/services/auth/get-current-user";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a free SPASCLE account to save your progress and earn XP, streaks and badges.",
  alternates: { canonical: ROUTES.signUp },
};

async function SignUpContent() {
  if (await getCurrentUser()) redirect(ROUTES.journey);
  return (
    <>
      <OAuthSignIn />
      <SignUpForm />
    </>
  );
}

export default function SignUpPage() {
  return (
    <AuthCard
      title="Create your account"
      description="Free, and it keeps your progress, XP and streak safe across devices."
      footer={
        <>
          Already have an account?{" "}
          <Link href={ROUTES.signIn} className="font-semibold text-on-primary underline underline-offset-4 hover:text-secondary">
            Sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-96" aria-hidden />}>
        <SignUpContent />
      </Suspense>
      <ContinueAsGuest />
      <LegalConsentNote />
    </AuthCard>
  );
}
