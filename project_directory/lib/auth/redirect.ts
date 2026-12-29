import { ROUTES } from "@/lib/constants/routes";

/** Internal sections a sign-in may return to. Everything else falls back. */
const ALLOWED_REDIRECT_PREFIXES = [ROUTES.journey, ROUTES.quests, ROUTES.profile, ROUTES.leagues, ROUTES.learn, ROUTES.resetPassword] as const;

/**
 * Returns a safe internal path to redirect to after an auth step, so a crafted
 * `?next=` can't send users to another site (open redirect).
 *
 * @param requestedPath - Untrusted value, usually from a query string or form.
 * @param fallbackPath - Used when the value is missing or not allowed.
 * @returns `requestedPath` when it is an allowed same-site path, otherwise `fallbackPath`.
 *
 * @example
 * getSafeRedirectPath("//evil.example"); // "/journey"
 */
export function getSafeRedirectPath(requestedPath: unknown, fallbackPath: string = ROUTES.journey): string {
  if (typeof requestedPath !== "string" || !requestedPath.startsWith("/")) return fallbackPath;
  // Reject protocol-relative and backslash tricks that browsers treat as another host.
  if (requestedPath.startsWith("//") || requestedPath.includes("\\")) return fallbackPath;

  const pathname = new URL(requestedPath, "http://localhost").pathname;
  const isAllowed = ALLOWED_REDIRECT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return isAllowed ? requestedPath : fallbackPath;
}
