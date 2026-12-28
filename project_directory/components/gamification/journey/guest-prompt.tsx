import Link from "next/link";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";

interface GuestPromptProps {
  /** Page to come back to after signing in. */
  returnPath?: string;
  description?: string;
}

/** Invites signed-out visitors to create an account so their progress is saved (decision D2). */
export function GuestPrompt({
  returnPath = ROUTES.journey,
  description = "Lessons are free to read. Create an account to earn XP, keep a streak and pick up where you left off.",
}: GuestPromptProps) {
  return (
    <section
      aria-labelledby="guest-prompt-heading"
      className="flex items-center gap-4 rounded-2xl border-2 border-border bg-surface p-4 sm:p-5"
    >
      <SpascleMascot pose="wave" isAnimated={false} title="Spascle" className="hidden w-16 shrink-0 sm:block" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <h2 id="guest-prompt-heading" className="text-h4 text-foreground">
            Save your progress
          </h2>
          <p className="text-body-sm text-foreground-secondary">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href={ROUTES.signUp}>Create account</Link>
          </Button>
          <Button asChild size="sm" variant="secondary">
            <Link href={`${ROUTES.signIn}?next=${encodeURIComponent(returnPath)}`}>Sign in</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
