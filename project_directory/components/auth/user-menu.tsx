import { LogOut, Route, UserRound } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AccountContextSync } from "@/components/learning/context/account-context-sync";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getSupabaseConfig } from "@/lib/env";
import { ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils";
import { signOut } from "@/services/auth/actions";
import { getCurrentProfile } from "@/services/profile/get-current-profile";

/**
 * Account entry point for headers (SRS FR-082, FR-083): a "Sign in" link when
 * signed out, or an avatar menu with the learner's name and "Sign out".
 * Reads the session, so render it inside `<Suspense>`. Renders nothing when
 * accounts are not configured.
 */
export async function UserMenu({ className }: { className?: string }) {
  if (!getSupabaseConfig()) return null;
  const learnerProfile = await getCurrentProfile();

  if (!learnerProfile) {
    return (
      <Button asChild variant="secondary" size="sm" className={cn("sm:h-10 sm:px-3", className)}>
        <Link href={ROUTES.signIn}>Sign in</Link>
      </Button>
    );
  }

  const initial = learnerProfile.displayName.charAt(0).toUpperCase();
  return (
    <Popover>
      <AccountContextSync userId={learnerProfile.userId} accountContext={learnerProfile.scientificContext} />
      <PopoverTrigger
        aria-label={`Account menu for ${learnerProfile.displayName}`}
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full bg-primary text-body-sm font-bold text-on-primary",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          className,
        )}
      >
        <span aria-hidden>{initial}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-64 flex-col gap-3">
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-foreground">{learnerProfile.displayName}</p>
          {learnerProfile.email && <p className="truncate text-body-sm text-foreground-secondary">{learnerProfile.email}</p>}
        </div>
        <Button asChild variant="secondary" className="w-full justify-start">
          <Link href={ROUTES.journey}>
            <Route aria-hidden />
            Your journey
          </Link>
        </Button>
        <Button asChild variant="secondary" className="w-full justify-start">
          <Link href={ROUTES.profile}>
            <UserRound aria-hidden />
            Profile and settings
          </Link>
        </Button>
        <form action={signOut}>
          <Button type="submit" variant="ghost" className="w-full justify-start">
            <LogOut aria-hidden />
            Sign out
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

/** Same-size placeholder while the session is read, so the header doesn't shift. */
export function UserMenuFallback() {
  return <span aria-hidden className="size-9 shrink-0" />;
}
