import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { getCurrentUser } from "@/services/auth/get-current-user";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

/** The recovery link signs the user in first (/auth/confirm), so no session means the link expired. */
async function ResetPasswordContent() {
  if (!(await getCurrentUser())) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-body text-foreground-secondary">Your reset link has expired or was already used.</p>
        <Button asChild>
          <Link href={ROUTES.forgotPassword}>Request a new link</Link>
        </Button>
      </div>
    );
  }
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="You'll stay signed in on this device.">
      <Suspense fallback={<div className="h-64" aria-hidden />}>
        <ResetPasswordContent />
      </Suspense>
    </AuthCard>
  );
}
