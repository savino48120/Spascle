"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/lib/constants/routes";

const PAGES_WITH_GUEST_LINK: readonly string[] = [ROUTES.signIn, ROUTES.signUp];

/**
 * "Continue as guest" in the auth header, visible without scrolling on any
 * screen. Only on sign-in and sign-up: the password pages serve people who
 * already have an account.
 */
export function GuestHeaderLink() {
  const pathname = usePathname();
  if (!PAGES_WITH_GUEST_LINK.includes(pathname)) return null;

  return (
    <Link
      href={ROUTES.journey}
      className="inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-body-sm whitespace-nowrap sm:px-3 font-medium text-on-primary hover:bg-on-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-primary"
    >
      Continue as guest
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}
