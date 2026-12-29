# SPASCLE: API Contracts

Status: Living document. Covers what is implemented; update it in the same PR as any change.
Last updated: 28 December 2026 (M4: XP, crystals and streaks)

SPASCLE has no public REST API. The browser talks to the server through
**Server Actions** (form submissions) and a few **Route Handlers**. The
database is reached only from the server, with the learner's own session, so
Row Level Security applies to every query.

Every Server Action is a public endpoint: it validates its input with Zod on
the server, whatever the form did, and never trusts a user id sent by the client.

---

## 1. Shared types

```ts
// lib/auth/form-state.ts
type AuthFormState =
  | { status: "idle" }
  | {
      status: "error";
      message?: string;                                  // shown in an alert
      fieldErrors?: Partial<Record<string, string[]>>;   // shown under each field
      fields?: Partial<Record<string, string>>;           // safe input echoed back (never passwords)
    }
  | { status: "success"; message: string };
```

Actions are called with `useActionState(action, { status: "idle" })`, so each
has the signature `(previousState: AuthFormState, formData: FormData) => Promise<AuthFormState>`.

Errors never reveal whether an email has an account. Supabase Auth applies the
rate limits configured in `supabase/config.jsonc`; a rate-limited call returns
"Too many attempts...". When Supabase isn't configured, every action returns
"Accounts aren't available right now".

---

## 2. Auth Server Actions (`services/auth/actions.ts`)

| Action | Form fields (Zod schemas in `lib/validations/auth.ts`) | Success | Notable errors |
|---|---|---|---|
| `signUp` | `displayName` 2–32 chars, `email`, `password` (8–72, a letter and a digit), `timeZone` (set from the browser) | `success`: "We sent a confirmation link..." (also for an existing email) | field errors, `weak_password` |
| `signInWithPassword` | `email`, `password`, optional `next` | Redirects to `next` if it passes the allow-list, else `/journey` | "Email or password is incorrect.", "Please confirm your email first." |
| `sendMagicLink` | `email` | `success`: "If ... has an account..." | never creates accounts |
| `requestPasswordReset` | `email` | `success`: "If ... has an account..." | |
| `updatePassword` | `password`, `confirmPassword` (must match) | Redirects to `/journey` | no session: "Your reset link has expired"; `same_password` |
| `signOut` | none | Signs out this device, redirects to `/sign-in` | errors are logged; the redirect still happens |
| `signInWithOAuth` | `provider` (`google` or `github`, `lib/auth/oauth-providers.ts`), optional `next` | Redirects to the provider's consent screen; the provider returns to `/auth/callback`. Creates the account on first use | invalid provider, provider disabled or Supabase error: redirects to `/sign-in?error=oauth-failed` |

`signInWithOAuth` is a plain form action (no `useActionState`). Buttons show
only for providers Supabase reports as enabled (`GET /auth/v1/settings`, read by
`getEnabledOAuthProviders()` and cached for a few minutes). Apple is not
offered: it needs a paid Apple Developer Program membership.

### Progress Server Action (`services/progress/actions.ts`)

| Action | Input | Result (`types/progress.ts`) |
|---|---|---|
| `completeNode(nodeId, options?)` | roadmap node id (`lib/validations/progress.ts`), e.g. `python-fundamentals/strings/exercise`; `options.isKnowledgeCheckFirstTry` (boolean, lessons) | `{ status, reward? }`. `status`: `saved`, `already-saved`, `guest` (signed out; nothing saved), `locked` (earlier steps unfinished), `unknown`, `rate-limited`, `error`. `reward` (`saved`/`already-saved`): `xpAwarded`, `totalXp`, `crystals`, `currentStreak`, `isStreakExtended`, `levelUp` (`{ level, title }` or `null`), `streakMilestone` (number or `null`), `streakFreezesUsed`, `isStreakFreezeEarned`, `questsCompleted` (`{ title, rewardCrystals }[]`), `achievementsUnlocked` (`{ slug, title, rewardCrystals }[]`, from `sync_my_achievements()`; `crystals` includes their rewards). Revalidates `/journey` and `/profile` when XP was awarded |

### Gamification Server Actions (`services/gamification/actions.ts`)

| Action | Input | Result |
|---|---|---|
| `recordCodeRun(hasFigure?)` | `hasFigure`: the run drew a Matplotlib figure (called by the code editor after a run finishes, success or error) | `{ questsCompleted, achievementsUnlocked }` finished by this run; both empty for guests and failures. Never awards XP |
| `buyStreakFreeze()` | none | `{ status, crystals?, streakFreezes? }`. `status`: `purchased`, `not-enough-crystals`, `max-freezes`, `guest`, `error`. Revalidates `/journey` and `/quests` after a purchase |

### Profile Server Actions (`services/profile/actions.ts`)

| Action | Input | Result |
|---|---|---|
| `updateProfile(state, formData)` | `displayName` (2–32), `timeZone` (IANA, checked by the database), `scientificContext` (slug), `isLeagueOptOut` (checkbox) (`lib/validations/profile.ts`) | `AuthFormState`: field errors, or `success`. Revalidates `/profile`, `/journey`, `/quests` |
| `saveScientificContext(slug)` | scientific context slug (header select) | `true` when saved to the account; `false` for guests and failures |
| `deleteAccount(state, formData)` | `confirmation` = `DELETE` | Calls `delete_my_account()`, clears the session cookies and redirects to `/sign-in?account=deleted`; field error or `error` state otherwise |

Redirect allow-list (`lib/auth/redirect.ts`): `/journey`, `/quests`, `/profile`, `/learn...`,
`/reset-password`. Protocol-relative URLs, backslashes, other hosts and paths
that normalise outside the list fall back to `/journey`.

---

## 3. Route Handlers

### `GET /auth/confirm`

Target of every auth email (`supabase/templates/*.html`).

| Query parameter | Rule |
|---|---|
| `token_hash` | required, at most 512 characters |
| `type` | one of `email`, `recovery`, `signup`, `magiclink`, `email_change`, `invite` |
| `next` | optional; passed through the redirect allow-list |

- Success: verifies the token (`verifyOtp`), sets the session cookies, `307` to `next`.
- Any failure (missing, invalid, expired or reused link): `307` to `/sign-in?error=link-invalid`.

### `GET /auth/callback`

Return address for Google and GitHub sign-in (set by `signInWithOAuth`).

| Query parameter | Rule |
|---|---|
| `code` | required, at most 512 characters; exchanged with `exchangeCodeForSession` (PKCE) |
| `next` | optional; passed through the redirect allow-list |

- Success: sets the session cookies, `307` to `next`.
- Missing or bad code, or a cancelled consent screen: `307` to `/sign-in?error=oauth-failed`.

---

## 4. Server-side reads (not callable from the browser)

| Function | Returns | Notes |
|---|---|---|
| `getCurrentUser()` (`services/auth/`) | `{ id, email } \| null` | Verified with `auth.getClaims()`; memoised per request |
| `getCurrentProfile()` (`services/profile/`) | `{ userId, email, displayName, timeZone, scientificContext, isLeagueOptOut } \| null` | RLS limits the query to the learner's row |
| `getAchievementBadges(userId)` (`services/profile/`) | `AchievementBadge[]` | Every achievement, `unlockedAt` set for the learner's own unlocks; all locked for guests |
| `getJourneyState()` (`services/gamification/`) | `JourneyState` (`types/gamification.ts`) | `isGuest` when signed out; roadmap uses saved progress |
| `getCompletedNodeIds()` (`services/progress/`) | `string[]` | RLS limits rows to the learner; memoised per request |
| `getLearnerStats(profile)` (`services/gamification/`) | `LearnerStats` | Reads `learner_stats`; streak shown as 0 once more local days are missed than freezes held |
| `getDailyQuests()` (`services/gamification/`) | `DailyQuest[] \| null` | Calls `get_daily_quests()`; `null` on failure (starter quests shown) |
| `getMyLeague()` (`services/gamification/`) | `LeagueStanding \| null` | Calls `get_my_league()`, validates it (`lib/validations/leagues.ts`); `null` on failure (starter Copper standing shown) |
| `getEnabledOAuthProviders()` (`services/auth/`) | `OAuthProvider[]` | From Supabase's public settings endpoint; cached (`cacheLife("minutes")`) |

---

## 5. Database (Supabase Data API)

The app only uses the Data API with the learner's session. Direct access with
the publishable key is limited by these rules.

### `public.profiles`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid, PK | = `auth.users.id`, cascades on delete |
| `display_name` | text | 2–32 characters |
| `time_zone` | text | valid IANA zone (checked by trigger), default `UTC` |
| `scientific_context` | text | one of the six context slugs, default `materials-science` |
| `is_league_opt_out` | boolean | default `false` |
| `created_at`, `updated_at` | timestamptz | `updated_at` maintained by trigger |

| Operation | `anon` | `authenticated` |
|---|---|---|
| select | none | own row only |
| insert | none | none (created by `handle_new_user()` on sign-up) |
| update | none | own row; only `display_name`, `time_zone`, `scientific_context`, `is_league_opt_out` |
| delete | none | none (removed with the auth user) |

`handle_new_user()` takes the name from `display_name` (email sign-up), else
`full_name`, `name` or `user_name` (Google and GitHub), else `Learner`.

Covered by `supabase/tests/profiles.db.test.ts` (`npm run test:db`).

### `public.course_nodes`

Roadmap steps synced from `data/python-course.ts` by `supabase/seeds/course_nodes.sql`
(regenerate with `npm run db:catalogue`). No access for `anon` or `authenticated`;
read only by `complete_node()`.

### `public.lesson_progress`

| Operation | `anon` | `authenticated` |
|---|---|---|
| select | none | own rows only |
| insert, update, delete | none | none; written only by `complete_node()` |

### `rpc complete_node(target_node_id text, is_knowledge_check_first_try boolean = false) → jsonb`

Security definer. Rejects signed-out callers (`42501`). `status` is `completed`,
`already_completed`, `unknown_node` (missing or unpublished), `locked` (an
earlier published node in the course is unfinished) or `rate_limited` (10 new
completions a minute). `completed` and `already_completed` also carry
`xp_awarded`, `previous_total_xp`, `total_xp`, `crystals`, `current_streak`,
`is_streak_extended`, `streak_freezes`, `streak_freezes_used`, `is_streak_freeze_earned` and
`quests_completed` (`[{ quest_kind, target, reward_crystals }]`). XP: lesson 10, exercise 15, lab 40, +5 first-try quiz
(lessons), review 2 (once per node per local day, 5 a day).
Covered by `supabase/tests/lesson-progress.db.test.ts` and `xp-and-stats.db.test.ts`.

### `public.xp_events`, `public.learner_stats`

Select own rows only (`authenticated`); no access for `anon`; no client writes.
Written only by `award_xp(user, source_type, source_id, amount, idempotency_key, occurred_at)`,
which only the service role (tests) and `complete_node()` can run. `(user_id, idempotency_key)`
is unique, so an award is never counted twice. A local day (profile time zone) with 10+ XP
counts for the streak; crystals are 1 per 10 XP. A later day keeps the streak when the learner
holds a freeze for every missed day (those freezes are used); every 7th streak day earns a
freeze (max 2). `learner_stats.last_code_run_at` rate-limits `record_code_run()`.

### `public.daily_quests`

Select own rows only (`authenticated`); no client writes. Key `(user_id, quest_date, slot)`,
three slots per local date: `earn-xp` (20/30/50 XP for 5/10/15 crystals), `complete-lessons`
(1/2/3 for 5/10/15), and one of `run-code` (3 runs, 5), `complete-exercise` (1, 10) or
`perfect-check` (1, 10). Picked from `md5(user_id, date, slot)` and stored on first use, so they
never reroll. Progress moves only in `award_xp()` and `record_code_run()`; crystals are paid
once, when `completed_at` is first set.

### `rpc get_daily_quests() → setof daily_quests`

Security definer, `authenticated` only (`42501` otherwise). Creates and returns today's three
quests in the learner's time zone.

### `rpc record_code_run(has_figure boolean = false) → jsonb`

Security definer, `authenticated` only. `{ status: 'recorded' | 'rate_limited', quests_completed, achievements_unlocked }`.
At most one counted run every 3 seconds; quest progress only, never XP. `has_figure` sets
`learner_stats.first_figure_at` (Plot Twist) even when the run is rate limited.

### `rpc buy_streak_freeze() → jsonb`

Security definer, `authenticated` only. Price 20 crystals, at most 2 held, checked under a row
lock. `{ status: 'purchased' | 'not_enough_crystals' | 'max_freezes', crystals, streak_freezes }`.
Covered by `supabase/tests/daily-quests.db.test.ts`.

### `public.achievements`, `public.user_achievements`

`achievements` (`slug`, `reward_crystals`, `sort_order`) is readable by everyone and must match
`lib/gamification/achievements.ts` (titles and descriptions live there). `user_achievements`
(`user_id`, `achievement_slug`, `unlocked_at`): learners select their own rows only; no writes.

### `rpc sync_my_achievements() → jsonb`

Security definer, `authenticated` only (`42501` otherwise). Unlocks every achievement the learner
has earned from facts already stored (code runs, figures, completed nodes, longest streak), pays
each reward once, and returns `{ achievements_unlocked: [{ slug, reward_crystals }], crystals }`.
Safe to call at any time. The internal `sync_achievements(uuid)` is `service_role` only.

### `rpc delete_my_account() → void`

Security definer, `authenticated` only. Deletes the caller's `auth.users` row; every learner
table cascades. Covered by `supabase/tests/achievements.db.test.ts`.

### `public.league_cohorts`, `public.league_memberships`

RLS on, no policies and no grants: clients can't read them. Written by the `xp_events`
insert trigger (`join_league_week()`: first XP of a UTC week, not opted out, newest open cohort
of the learner's tier under 30) and by `close_finished_leagues()`. `learner_stats.league_tier`
(1 Copper … 7 Palladium) holds the current tier. Opting out deletes the learner's memberships in
open cohorts (trigger on `profiles.is_league_opt_out`).

### `rpc get_my_league() → jsonb`

Security definer, `authenticated` only (`42501` otherwise). Returns `{ tier, week_start,
week_ends_at, weekly_xp, is_opted_out, rank, leaderboard: [{ rank, display_name, weekly_xp,
is_me }], last_week: { tier, rank, outcome } | null }`. Other learners' names go through
`league_display_name()` ("Ada L.", links and emails become "Learner"); no ids are returned.
Covered by `supabase/tests/leagues.db.test.ts`.

### `close_finished_leagues(as_of timestamptz = now()) → integer` (`service_role` only)

Ranks every open cohort whose week ended before `as_of` (weekly XP desc, then join time), sets
`final_rank`, `final_xp` and `outcome`, moves tiers (top 7 up unless Palladium, bottom 5 down
unless Copper) and closes the cohort. Idempotent. Scheduled by `pg_cron` job
`close-finished-leagues` at 00:05 UTC every Monday.
