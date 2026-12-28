import Link from "next/link";
import { ROUTES } from "@/lib/constants/routes";

const linkClassName = "font-medium text-foreground-secondary underline underline-offset-2 hover:text-primary-emphasis";

/** "By continuing you agree…" line shown under the sign-in and sign-up options. */
export function LegalConsentNote() {
  return (
    <p className="text-center text-caption text-foreground-muted">
      By continuing, you agree to our{" "}
      <Link href={ROUTES.terms} className={linkClassName}>
        Terms
      </Link>{" "}
      and confirm you&apos;ve read our{" "}
      <Link href={ROUTES.privacy} className={linkClassName}>
        Privacy policy
      </Link>
      .
    </p>
  );
}
