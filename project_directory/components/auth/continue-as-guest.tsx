import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants/routes";

/**
 * Prominent way past the sign-in wall (decision D2): guests can use every
 * lesson and exercise; only saving progress needs an account (D6).
 */
export function ContinueAsGuest() {
  return (
    <div className="flex flex-col gap-2 border-t border-divider pt-6">
      <Button asChild variant="secondary" size="lg" className="w-full border-border-strong">
        <Link href={ROUTES.journey}>
          Continue without an account
          <ArrowRight aria-hidden />
        </Link>
      </Button>
      <p className="text-center text-body-sm text-foreground-secondary">Every lesson is free to use. Sign up any time to save your progress.</p>
    </div>
  );
}
