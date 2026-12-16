import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";
import { getSupabaseConfig } from "@/lib/env";
import { getCurrentUser } from "@/services/auth/get-current-user";

/**
 * Shown inside the celebration to guests only: progress isn't kept without an
 * account (decision D6). Renders nothing for members, or when accounts aren't
 * configured. Must sit inside a `Suspense` boundary because it reads cookies.
 */
export async function CelebrationAccountPrompt() {
  if (!getSupabaseConfig()) return null;
  const currentUser = await getCurrentUser();
  if (currentUser) return null;

  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-2xl bg-surface-secondary px-4 py-3">
      <p className="text-body-sm text-foreground-secondary">
        Guest progress isn&apos;t saved. Create a free account to keep your XP and streak.
      </p>
      <Button asChild size="sm" variant="secondary">
        <Link href={ROUTES.signUp}>Create free account</Link>
      </Button>
    </div>
  );
}
