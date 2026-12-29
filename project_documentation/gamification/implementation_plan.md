# Gamification: Implementation Plan

Status: In progress. M0 to M6 live on `main` and in production (28 Dec 2026), with Google and GitHub sign-in and sign-in as the entry point (D12). M7 (leagues) done on `feat/gamification` (29 Dec 2026); it reaches `main` once its migration is pushed to the hosted database (§6). Next: M8
Branch: `feat/gamification` (integration branch; milestones merge into it, then into `main`)
Last updated: 29 December 2026

This plan turns the Phase 1 prototype into a working feature. It replaces the
phase list in `gamification_plan.md` §4 as the delivery schedule; the
"what and why" stays in that document and the rules stay in
`gamification_mechanics.md` and `supabase_auth_and_data.md`.

---

## 1. Where we are (audit, 16 Dec 2026)

### Built (merged to `main` in PR #11)

| Area | State |
|---|---|
| `/journey` page, app shell (sidebar, mobile tab bar), loading and error states | Done, demo data |
| Roadmap: node building, linear unlocking, winding track, module banner, jump-to-current | Done |
| Spascle mascot (SVG, poses, reduced-motion aware) | Done, prototype artwork |
| Stats bar, level card, daily quests card, league card | Done, demo data |
| Level curve and titles (`lib/gamification/levels.ts`) | Done, pure functions |
| `JourneyState` contract + `getJourneyState()` service | Done, returns demo data |
| Docs and agent guides | Done |

### Gaps found

| # | Gap | Impact |
|---|---|---|
| G1 | **No way to complete anything.** Lessons have no "complete" action, exercises do not report a pass anywhere, labs have no completion | Nothing can award XP or move the roadmap. This is the core missing feature |
| G2 | **Exercise checks run only in the browser** (Pyodide + `isExpectedOutput`) | The server cannot verify a pass. See decision D3 |
| G3 | No backend: no Supabase packages, clients, `proxy.ts`, migrations or env validation | Blocks auth and persistence |
| G4 | No automated tests or test runner | CLAUDE.md §15 requires tests for business logic (levels, roadmap, XP, streaks) |
| G5 | Roadmap ignores whether a lesson is published (`getPublishedLessonKeys`) | A learner can be sent to an unwritten lesson as their "current" step |
| G6 | Nav items Practice, Quests, Leagues, Profile have no pages ("Soon") | Quests (M5), Profile (M6) and Leagues (M7) built; Practice still "Soon" |
| G7 | Journey and `/learn/python` are not linked to each other; landing CTA goes to `/learn/python` | Journey is hard to find |
| G8 | `cacheComponents` is on | Reading cookies (auth) in a page requires `Suspense` boundaries around dynamic parts; plan for it in M2 |
| G9 | `api_contracts.md` is empty | Server Action contracts should be documented as they are built |

---

## 2. Decisions

All recommendations below were **accepted** by the product owner on
16 December 2026. Change a decision here first if it is revisited.

| ID | Question | Decision | Blocks |
|---|---|---|---|
| D1 | Does `/journey` replace `/learn/python` as the course home? | Keep both. `/journey` becomes the signed-in home; `/learn/python` stays the public outline (good for SEO and guests). Add links both ways | M1 |
| D2 | Can guests (signed out) use the Journey? | Yes, read-only preview with demo-free empty progress and a sign-up prompt. Lessons stay fully public (PRD: no paywall on learning) | M1, M2 |
| D3 | How are exercise passes trusted, given code runs in the browser? | MVP: accept a client-reported pass, but the server validates the node exists, prerequisites are met, it is idempotent (XP once) and rate-limited. Re-evaluate before leagues (M7), where cheating affects others; options then are a server-side runner or excluding exercise XP from league scores. **Revisited 29 Dec 2026 (M7):** all XP counts in leagues. Every XP source is once per node or capped per day, so fake passes can claim the published course's XP only once (one strong week, not a lasting lead), and excluding exercises would not help since lesson completions are client-reported too. Revisit if the course grows a lot or cheating shows up | M3 |
| D4 | Keep "energy"? | Remove it from the UI in M1 (mechanics §5 recommends no learning limits). Keep the field out of `LearnerStats` | M1 |
| D5 | Auth methods for launch | Email + password and magic link first; Google and GitHub OAuth in the same milestone if the Supabase project is set up for them; ORCID later. **Updated 28 Dec 2026:** Google and GitHub built. Apple dropped for now: it needs a paid Apple Developer Program membership, and only free providers are wanted | M2 |
| D6 | Keep progress made before signing up? | No (re-confirmed 16 Dec 2026). Guests can use every lesson, exercise and celebration, but nothing is saved; progress starts at sign-up. The celebration screen invites guests to sign up | M3 |
| D7 | Linear unlocking or free navigation? | Roadmap shows linear "next step", but lessons remain open by URL (learning first). Locked nodes are visual guidance; the server only refuses XP for nodes whose prerequisites are incomplete | M3 |
| D9 | How do lessons become less text-heavy? (16 Dec 2026) | Redesign the presentation first: a Coddy-inspired lesson player with short steps, a key-points view and code/quiz beside the text. Existing lesson text stays; trimming it is later content work | M3a |
| D10 | Does the player replace the current lesson and exercise pages? (16 Dec 2026) | Yes, at the **same URLs**. The course overview `/learn/python` stays as the public outline. See §2.1 | M3a |
| D11 | How do we break up long reading? (16 Dec 2026) | A one-question **checkpoint** after every two reading-heavy steps in a row (no runnable code, or 100+ words). Continue unlocks on the correct answer; learners can retry. Not needed after the final step, which leads into the quick check. Enforced by a content test | M3a |
| D12 | What is the site's entry point? (28 Dec 2026) | The sign-in page. `/` redirects to `/sign-in`, which sends signed-in learners to `/journey` and offers guests a clear "Continue without an account" (card) and "Continue as guest" (header) to `/journey`. The landing page moves to `/about`, linked from sign-in ("What is SPASCLE?") | M3b |
| D8 | Supabase projects | One project for development, one for production; local development with `supabase start` (Docker) | M2 |

### 2.1 Why the player replaces the lesson pages (D10)

- **Same URLs.** `/learn/python/<module>/<lesson>` and `.../exercise` keep working, so the
  Journey, bookmarks, search results and shared links don't break.
- **Still readable by search engines.** The whole lesson is rendered on the server; the
  player only changes which step is visible, so every step stays in the page HTML.
- **One experience to maintain.** Two versions of every lesson would double the design,
  testing and content work for each change.
- **The overview stays public.** `/learn/python` keeps the full course outline for people
  browsing and for SEO; the Journey is the learner's home. The old per-lesson course
  sidebar is replaced by a slim top bar with a close button (back to the Journey).
- **Inspired, not copied.** The split layout (text left, interactive panel right, slim
  top bar) is a common pattern; colours, mascot, icons and wording are SPASCLE's own.

---

## 3. Milestones (in priority order)

Each milestone is one branch off `feat/gamification`, one PR back into it,
and must leave the app working. Sizes: S ≈ 1 to 2 days, M ≈ 3 to 5 days,
L ≈ 1 to 2 weeks (one developer).

```
M0 Foundations ─► M1 Prototype hardening ─► M2 Auth ─► M3 Progress ─► M4 XP, levels, streaks
                                                                        │
                                  M7 Leagues ◄─ M6 Achievements, Profile ◄─ M5 Quests, crystals
                                                                        │
                                                    M8 Release hardening ─► merge to main
```

### M0: Foundations and quality gates (S): done

Goal: a safe base for everything after it.

- [x] Vitest (`vitest.config.mts`, `npm test`); co-located `*.test.ts` files.
- [x] Unit tests for `levels.ts` and `roadmap.ts` (23 tests).
- [x] `npm test` step in CI.
- [x] `@types/node` aligned with the Node 24 runtime in `.nvmrc` (was v20; Vitest required the match).
- [x] Decisions D1 to D8 recorded.
- Moved to M2: `lib/env.ts` and `zod` (nothing to validate until Supabase variables exist).
- Owner action: commit the Next.js-managed `AGENTS.md` block with this work so the tree stays clean.

Done when: CI runs lint, type check, tests and build; tests cover existing gamification logic.

### M1: Journey prototype hardening (S): done

Goal: the prototype is correct and reachable before it gets real data.

- [x] G5: new `coming-soon` node state for unwritten lessons, their exercises and labs. Never `current`, never blocks later steps (all six labs are placeholders today, so without this the first lab would have stopped progress). Dashed coin, hourglass icon, explanatory popover. `RoadmapNode.isReached` drives the trail.
- [x] `buildRoadmapSections(course, progress)` now takes a `RoadmapProgress` object; `getPublishedLabModuleSlugs()` in `lib/course.ts` lists written labs (none yet).
- [x] `hasCompletedCourse()` ignores coming-soon steps for the trophy.
- [x] D4: energy removed from `LearnerStats`, stats bar, demo data and tokens.
- [x] D1: "Journey" link in the learning header (`md+`), "Your journey" in the course sidebar (also the mobile menu), "View your journey" button on the course overview. The module banner already links back to the outline.
- [x] "Soon" nav items were already non-focusable `aria-disabled` placeholders; no change needed.
- [x] Manual pass in a browser (28 Dec 2026): keyboard Tab/Enter through the roadmap with visible focus, light and dark themes, no horizontal overflow at 360px. A full audit with assistive technology stays in M8.

### M2: Supabase foundation and authentication (L): done

Goal: learners can create an account and sign in. Covers SRS FR-080 to FR-083.

- [x] `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `server-only`; Supabase CLI as a dev dependency.
- [x] `lib/env.ts`: Zod-validated config. Both variables missing → accounts off (guest mode, so CI and Vercel previews without Supabase still work); partial or malformed → throws.
- [x] `lib/supabase/server.ts` (per-request client; `await connection()` keeps the client's clock read at request time under `cacheComponents`), `lib/supabase/proxy.ts` + `proxy.ts` (session refresh, forwards Supabase's cache-control headers). No browser client or admin client yet: nothing needs them.
- [x] Local stack: `supabase/config.jsonc` (email confirmation on, 8+ character passwords with letters and digits, localhost redirects), email templates in `supabase/templates/` that link to `/auth/confirm` (token-hash flow, works across devices).
- [x] Migration `20261216000000_create_profiles.sql`: `profiles`, RLS, column-level update grants, time-zone validation trigger, `handle_new_user()` that sanitises sign-up metadata.
- [x] `types/database.types.ts` generated (`npm run db:types`).
- [x] Pages `/sign-in` (password or magic link), `/sign-up`, `/forgot-password`, `/reset-password`; route handler `/auth/confirm`; sign-out action. `components/auth/`, shadcn `Input` and `Label` restyled with tokens.
- [x] Account menu (`UserMenu`) in the learning header, landing header (`sm+`), Journey sidebar and Journey mobile bar.
- [x] Journey: demo data removed. Guests and new learners see starter values; guests get a "Save your progress" prompt (D2).
- [x] Contracts in `api_contracts.md`.
- [x] Google and GitHub OAuth (28 Dec 2026): `signInWithOAuth` action, `/auth/callback` route (PKCE code exchange), buttons on sign-in and sign-up shown only for providers Supabase reports as enabled, `handle_new_user()` takes the provider's name (migration `20261228000000`). Tested up to the provider's consent screen with a dummy client; a full round trip needs real provider keys.
- Deferred: profile editing (M6).

Verification:
- Unit tests: 48 (schemas, redirect allow-list, levels, roadmap).
- Database tests: 10, `npm run test:db` against the local stack (own-row access, no cross-user reads or writes, protected columns, no insert/delete, time-zone and name validation, sanitised sign-up metadata, cascade delete). Not in CI yet (needs Docker; planned for M8).
- Manual, production build in Chrome: sign-up validation errors, sign-up, confirmation email (Mailpit), link sign-in, account menu, sign-out, wrong and correct password, `next` redirect. curl: invalid, reused and open-redirect links rejected; signed-in visit to `/sign-in` redirects.
- Password reset checked end to end in the browser on 28 Dec 2026 (request, email, link, new password, signed in to the Journey).

**Before deploying (see also §6):** add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to Vercel, push the migration to the hosted project (`supabase link`, `supabase db push`), copy the three email templates and the auth settings into the dashboard, and configure SMTP.

### M3a: Lesson player and celebration (L)

Goal: lessons feel short, guided and rewarding, for guests and members alike (D9, D10).

- Immersive player layout for lessons and exercises (route group, same URLs): slim top bar
  (close → Journey, title, step progress, stats or sign-in, scientific field, theme).
- Lessons split into steps at each heading; one step at a time with Back / Continue, a
  segmented progress bar and a "Key points" tab (learning objectives).
- Right panel per step: the step's code in a runnable editor; otherwise Spascle with a short
  tip. Final step: "Ready for a quick check?" with Start / Skip, then the knowledge check.
- Exercises: problem and requirements on the left; editor, run, output and expected output
  on the right.
- Celebration when a lesson or exercise is finished: Spascle in a new "cheer" pose, confetti,
  XP earned, a **Continue** call to action to the next step, and a sign-up prompt for guests.
  Reduced-motion safe.
- Small screens: one column; the interactive panel follows the step's text.

Done when: every published lesson and exercise works in the player on desktop and mobile;
keyboard users can move through steps, the quiz and the celebration; build, lint, tests pass.

Status (16 Dec 2026), on `feat/gamification-m3-progress`, not yet committed:

- [x] `(course)` and `(player)` route groups; same URLs
- [x] `splitLessonIntoSteps` with unit tests (all 24 lessons give 3–8 steps)
- [x] Lesson player: steps, Key points tab, Try-it panel, quick check intro and quiz
- [x] Exercise player: problem left, editor right, celebration on first correct output
- [x] Celebration dialog with Spascle's new `cheer` pose, confetti (off under reduced motion),
      XP, Continue, guest sign-up prompt
- [x] Checked in the browser on desktop and a 390px-wide phone view; lint, types, tests, build
- [x] Checkpoints (D11): 12 questions in 10 lessons; `lib/lesson-steps.test.ts` fails if any
      lesson has two reading-heavy steps in a row without one
- [ ] Trim lesson wording module by module (content work, later)

### M3b: Completing lessons and saving progress (L)

Goal: the core loop. Learners complete nodes and the roadmap moves. Covers FR-084, FR-085.

- `course_nodes` catalogue table seeded from `data/python-course.ts` + exercises by a script, so the database can validate node ids and prerequisites (keep the TypeScript files as the content source of truth; the seed script syncs them).
- `lesson_progress` table + RLS (read own, no direct writes).
- `complete_node` Postgres function (security definer, `search_path = ''`, rejects anonymous, unknown and locked nodes, idempotent).
- `completeNode` Server Action: Zod input, `getClaims()`, calls the function, returns a typed result.
- UI triggers:
  - Lesson: "Complete lesson" button at the end (and on knowledge-check success), then "Next" goes to the next roadmap node.
  - Exercise: on a passing check, call `completeNode` (D3).
  - Lab: "Finish lab" at the last step.
- `getJourneyState()` reads real progress for signed-in users, same `JourneyState` shape; demo fixture remains only for the guest preview, renamed accordingly.
- Course overview and sidebar show completion ticks.

Done when: completing a node updates the roadmap after reload; calling the action twice records one row; a locked or unknown node is rejected; tests for the action and the function.

Status (28 Dec 2026): done.

- [x] `course_nodes` (seeded by `supabase/seeds/course_nodes.sql`, generated from the outline by `npm run db:catalogue`), `lesson_progress`, `complete_node()`
- [x] `completeNode` action; lesson and exercise players call it when finished; the celebration says whether progress was saved
- [x] Journey, course sidebar and mobile nav read real progress; completion ticks
- [x] Lab "Finish lab": not needed yet, no lab is written (labs are `coming-soon` nodes)
- [x] Unit tests 120, database tests 22; checked in the browser (sign up, finish a lesson, roadmap moves, row saved once)
- The "+10 XP but 0 XP in the stats bar" gap is closed by M4

### M4: XP, levels and streaks, live (M)

Goal: stats become real and rewarding.

- `xp_events` and `learner_stats` tables + RLS (read own only).
- Extend `complete_node` to award XP with an idempotency key, update totals, crystals (1 per 10 XP) and streak in the same transaction using the profile time zone; return level-up and streak-milestone flags.
- Review XP (2 XP, max 5 per day) for re-completing.
- Celebration UI: lesson-complete screen (XP gained, level progress, Spascle cheer), level-up and streak milestone moments; skippable; reduced-motion safe.
- Stats bar and level card read real values.

Done when: XP cannot be forged (direct inserts fail under RLS; tested); streak rollover tested across time zones and a DST change; level-up shows exactly once.

Status (28 Dec 2026): done.

- [x] Migration `20261228010000_create_xp_and_stats.sql`: `xp_events` (unique idempotency key), `learner_stats`, read-own RLS, no client writes; existing completions backfilled with XP
- [x] `award_xp()` (service role only): one transaction for the event, total XP, crystals (1 per 10 XP) and streak (10+ XP in the profile's local day)
- [x] `complete_node(node, is_knowledge_check_first_try)` returns jsonb: lesson 10, exercise 15, lab 40, +5 for a perfect first-try quiz, review 2 XP (once per node per day, 5 a day)
- [x] Server Action validates the reply with Zod and adds `levelUp` and `streakMilestone` (`lib/gamification/completion-result.ts`); a level-up appears once because it is derived from that completion's before/after totals
- [x] Celebration shows the XP actually awarded, the streak (milestones 3, 7, 14, 30, 50, 100) and a level-up banner; stats bar and level card read `learner_stats`, with a lapsed streak shown as 0 (`lib/gamification/streaks.ts`)
- [x] Tests: unit 132, database 32 (forgery refused, review cap, Tokyo/New York day boundaries, London DST change); browser: perfect quiz → +15 XP and 1-day streak, level-up banner at 50 XP, Journey shows 55 XP, 5 crystals, level 2
- Streak freezes (column exists, always 0) come with crystal spending in M5

### M5: Daily quests and crystals (M)

- `daily_quests` (generated deterministically per user and local date) and quest progress updated inside the award path.
- Track "run code" events through a rate-limited Server Action (only quest progress, never XP).
- `/quests` page; daily quests card live.
- Spend crystals on streak freezes (max 2 held).

Done when: refreshing never rerolls quests; quest rewards are granted once; streak freeze is consumed correctly on a missed day.

Status (28 Dec 2026): done.

- [x] Migration `20261228020000_create_daily_quests.sql`: `daily_quests` (read own, no client writes), three quests per local date picked from `md5(user, date, slot)` and stored on first use
- [x] Quest progress inside `award_xp()` (XP, lessons, exercises, perfect knowledge checks) and `record_code_run()` (one counted run every 3 s, never XP); crystals paid once when a quest completes
- [x] Streak freezes: earned at every 7th streak day, bought for 20 crystals (`buy_streak_freeze()`), max 2; used up automatically to cover missed days; the stats bar keeps a covered streak alive
- [x] `/quests` page (quests, freeze shop, how it works; guest prompt), Quests nav item live, Journey quests card live with "View all"
- [x] Celebration lists finished quests and freezes earned or used; the code editor shows "Quest complete" when a run finishes the run-code quest
- [x] Tests: unit 136, database 41 (no reroll, rewards once, direct writes refused, rate limit, freeze purchase, freeze used on a missed day, kept when not enough, earned on day 7); browser: run-code quest, lesson quest in the celebration, freeze purchase 25 → 5 crystals

### M6: Achievements and profile (M): done

- [x] `achievements` catalogue (in the migration, so production gets it) and `user_achievements`; rewards in crystals (mechanics §8). Titles and descriptions in `lib/gamification/achievements.ts`; a database test keeps both in step.
- [x] Unlocks derived from stored facts by `sync_achievements()`, called after every award (`completeNode` → `sync_my_achievements()`) and inside `record_code_run(has_figure)`. Safe to repeat; catches up for learners who earned one before M6.
- [x] `learner_stats.first_figure_at`, set when the editor reports a Matplotlib figure (decision D3, like exercise passes).
- [x] `/profile` page: header, level and stats (incl. best streak), badges (locked ones visible with their reward), settings form (display name, time zone, default scientific field, league opt-out) and account deletion (type `DELETE`; `delete_my_account()` cascades). Guests see the badges and a sign-in prompt. Loading and error states. "Profile" in the sidebar, tab bar and account menu.
- [x] Scientific field follows the account: the header select saves it; on a learner's first sign-in on a device a guest choice moves to the account, after that the account wins (`AccountContextSync`).
- [x] Unlock moments: "Achievement unlocked" pill in the code editor and rows in the celebration dialog; badge art from Lucide icons on medal tiles.
- [x] Privacy policy: self-service deletion and profile edits.

Verification: 147 unit tests; 51 database tests (catalogue match, each trigger, once-only rewards, rate-limited figure runs, own-rows-only, no learner writes, internal function hidden, deletion removes only the caller and all their rows, guests refused). Browser (production build, local stack): Matplotlib run unlocked First Run and Plot Twist (+15 crystals on the profile); header field saved to the account; settings saved; deletion returned to sign-in with a notice and removed the user.

Done when: each achievement in mechanics §8 unlocks from its real trigger; a user can change and delete their own profile only.

### M7: Leagues (L)

- Revisit D3 first.
- Weekly cohorts (up to 30), weekly XP view, scheduled weekly rollover (Supabase cron / Edge Function) with promotion and demotion.
- `/leagues` page, read-only leaderboard exposing display name and weekly XP only.
- Display-name moderation and opt-out respected.

Done when: rollover tested on a fixture week; opted-out users never appear in cohorts; leaderboard leaks no other fields.

Status (29 Dec 2026): done.

- [x] D3 revisited: all XP counts (see §2).
- [x] Migration `20261229000000_create_leagues.sql`: `league_cohorts`, `league_memberships` (no client access), `learner_stats.league_tier`; joining on the first XP of a UTC week via an `xp_events` trigger; `close_finished_leagues()` scheduled with `pg_cron` (Mondays 00:05 UTC), idempotent and catching up on missed runs; `get_my_league()` returns shortened names and XP only.
- [x] Opt-out: never placed; opting out mid-week leaves the cohort at once.
- [x] Name moderation: leaderboards show "First L."; names that look like links or emails show as "Learner" and are refused by the profile form. The terms already let us change offensive names.
- [x] `/leagues` page: tier header with time left, last week's result, leaderboard with promotion and demotion zones (in words, not only colour), tier ladder, rules, opted-out and guest states, loading and error states. The Journey league card is live and links there; "Leagues" in the navigation.
- [x] Privacy policy updated (what others see in leagues).
- [x] Tests: 8 DB tests (`leagues.db.test.ts`: fixture-week rollover, Copper/Palladium bounds, 30-cap, opt-out, no extra fields, guests refused), unit tests for tiers, zones and mapping.

### M8: Release hardening (M)

- Playwright end-to-end tests: sign up → complete lesson → XP and roadmap update → sign out.
- Accessibility audit, performance check on mobile, analytics events for key actions (no personal data).
- Docs updated (this plan, `PROJECT_STRUCTURE.md`, `api_contracts.md`), remove "prototype" labels and `noindex` from `/journey`.
- Merge `feat/gamification` into `main`.

---

## 4. Working agreement

- Each milestone starts by re-reading the relevant spec and confirming open decisions.
- Business rules live in the database for anything that grants XP or progress; TypeScript mirrors them for display only.
- Every schema change is a migration; types regenerated in the same PR.
- Lint, type check, tests and build pass before a milestone PR is opened.
- Commits are made by the project owner.

## 6. Deploying to a hosted Supabase project

1. Vercel env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`.
2. Database: `npx supabase link --project-ref <ref>`, then `npx supabase db push --remote --include-seed`
   (CLI v3 targets the local stack unless `--remote` is given; run `--dry-run` first)
   (the seed fills `course_nodes`; without it every completion returns `unknown`). Re-run with
   `--include-seed` whenever lessons are added.
3. Auth → URL configuration: Site URL = the production URL; redirect URLs include
   `https://<domain>/**` (and the Vercel preview pattern if previews should sign in).
4. Auth → Providers: enable Google and GitHub with their client ID and secret. Register
   `https://<project-ref>.supabase.co/auth/v1/callback` as the callback in each provider's console.
5. Copy the three email templates and the password rules from `supabase/config.jsonc`; set up SMTP.

**Production status (28 Dec 2026).** Project `fyfjmpwcnvifgrcmzsrp` (eu-central-1). Steps 1–4 done (M5 and M6 migrations applied 28 Dec 2026; M7's also enables `pg_cron`, which the hosted project supports):
Vercel env set for Production only (previews run without accounts); all four migrations and
the seed applied; Site URL `https://spascle.vercel.app` with redirect `https://spascle.vercel.app/**`;
Google (app published, no logo so no verification) and GitHub enabled. Legal pages at `/privacy`
and `/terms` are linked from Google's consent screen. Step 5 (email templates, password rules,
SMTP) is still open: Supabase's built-in mailer allows only a few emails per hour.

## 5. Traceability

| Requirement | Milestone |
|---|---|
| FR-080 registration, FR-081 sign in/out, FR-082 status, FR-083 avatar | M2 |
| FR-084 persistent progress, FR-085 lesson completion | M3 |
| Mechanics §1 XP, §2 levels, §3 streaks, §4 crystals | M4 (crystal spending M5) |
| Mechanics §6 quests | M5 |
| Mechanics §8 achievements | M6 |
| Mechanics §7 leagues | M7 |
