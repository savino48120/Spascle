import { CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getSafeRedirectPath } from "@/lib/auth/redirect";
import { ROUTES } from "@/lib/constants/routes";
import { getCurrentUser } from "@/services/auth/get-current-user";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to SPASCLE to keep your learning progress, XP and streaks.",
  alternates: { canonical: ROUTES.signIn },
};

async function SignInContent({ searchParams }: PageProps<"/sign-in">) {
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" ? getSafeRedirectPath(next) : undefined;
  if (await getCurrentUser()) redirect(nextPath ?? ROUTES.journey);

  return (
    <>
      {error === "link-invalid" && (
        <Alert tone="error" role="alert">
          <CircleAlert aria-hidden />
          <AlertTitle>That link didn&apos;t work</AlertTitle>
          <AlertDescription>It may have expired or already been used. Sign in, or request a new link.</AlertDescription>
        </Alert>
      )}
      <SignInForm nextPath={nextPath} />
    </>
  );
}

export default function SignInPage(props: PageProps<"/sign-in">) {
  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to pick up your journey where you left off."
      footer={
        <>
          New to SPASCLE?{" "}
          <Link href={ROUTES.signUp} className="font-semibold text-on-primary underline underline-offset-4 hover:text-secondary">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-72" aria-hidden />}>
        <SignInContent {...props} />
      </Suspense>
    </AuthCard>
  );
}
