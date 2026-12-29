/**
 * Central route map. Always link through these so URLs stay consistent
 * when pages are added (information_architecture.md §3–4).
 *
/**
 * Path segment for a module's lab. Labs share the lesson route
 * (`[moduleSlug]/[lessonSlug]`), so no lesson may use this slug.
 */
export const LAB_SLUG = "lab";

export const ROUTES = {
  /** Entry point; redirects to `signIn` (next.config.ts), which sends signed-in learners to `journey`. */
  home: "/",
  /** Marketing landing page (SCR-001), moved off `/` when sign-in became the entry point. */
  about: "/about",
  /** Privacy policy (also linked from Google's and GitHub's sign-in consent screens). */
  privacy: "/privacy",
  /** Terms of service. */
  terms: "/terms",
  learn: "/learn",
  /** Gamified learning roadmap (gamification/journey_page_ui_spec.md). */
  journey: "/journey",
  /** Daily quests and the streak freeze shop (M5). */
  quests: "/quests",
  /** Learner profile: settings, stats, badges and account deletion (M6). */
  profile: "/profile",
  /** Weekly league leaderboard (M7). */
  leagues: "/leagues",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  /** Choose a new password; reached from the recovery email. */
  resetPassword: "/reset-password",
  /** Route handler that verifies email links (supabase/templates/). */
  authConfirm: "/auth/confirm",
  /** Route handler that finishes Google and GitHub sign-in (OAuth code exchange). */
  authCallback: "/auth/callback",
  /** Python learning home (SCR-002). */
  python: "/learn/python",
  lesson: (moduleSlug: string, lessonSlug: string) =>
    `/learn/python/${moduleSlug}/${lessonSlug}`,
  /** Guided lab at the end of a module. */
  lab: (moduleSlug: string) => `/learn/python/${moduleSlug}/${LAB_SLUG}`,
  /** Hands-on coding exercise that follows a lesson. */
  exercise: (moduleSlug: string, lessonSlug: string) =>
    `/learn/python/${moduleSlug}/${lessonSlug}/exercise`,
  /** Guided labs (placeholder until labs are published). */
  labs: "/learn/python/labs",
} as const;

/** In-page anchors on the landing page (used by header/footer links). */
export const LANDING_SECTIONS = {
  about: "about",
  howItWorks: "how-it-works",
  applications: "applications",
  pathway: "pathway",
} as const;
