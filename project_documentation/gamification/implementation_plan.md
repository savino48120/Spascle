# Gamification: Implementation Plan

Status: In progress. M0 and M1 merged (PR #12), M2 merged (PR #13) into `feat/gamification`. M3a in progress on `feat/gamification-m3-progress`
Branch: `feat/gamification` (integration branch, not merged to `main` until release)
Last updated: 16 December 2026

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
| G6 | Nav items Practice, Quests, Leagues, Profile have no pages ("Soon") | Fine for now; built in later milestones |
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
| D3 | How are exercise passes trusted, given code runs in the browser? | MVP: accept a client-reported pass, but the server validates the node exists, prerequisites are met, it is idempotent (XP once) and rate-limited. Re-evaluate before leagues (M7), where cheating affects others; options then are a server-side runner or excluding exercise XP from league scores | M3 |
| D4 | Keep "energy"? | Remove it from the UI in M1 (mechanics §5 recommends no learning limits). Keep the field out of `LearnerStats` | M1 |
| D5 | Auth methods for launch | Email + password and magic link first; Google and GitHub OAuth in the same milestone if the Supabase project is set up for them; ORCID later | M2 |
| D6 | Keep progress made before signing up? | No (re-confirmed 16 Dec 2026). Guests can use every lesson, exercise and celebration, but nothing is saved; progress starts at sign-up. The celebration screen invites guests to sign up | M3 |
| D7 | Linear unlocking or free navigation? | Roadmap shows linear "next step", but lessons remain open by URL (learning first). Locked nodes are visual guidance; the server only refuses XP for nodes whose prerequisites are incomplete | M3 |
| D9 | How do lessons become less text-heavy? (16 Dec 2026) | Redesign the presentation first: a Coddy-inspired lesson player with short steps, a key-points view and code/quiz beside the text. Existing lesson text stays; trimming it is later content work | M3a |
| D10 | Does the player replace the current lesson and exercise pages? (16 Dec 2026) | Yes, at the **same URLs**. The course overview `/learn/python` stays as the public outline. See §2.1 | M3a |
| D11 | How do we break up long reading? (16 Dec 2026) | A one-question **checkpoint** after every two reading-heavy steps in a row (no runnable code, or 100+ words). Continue unlocks on the correct answer; learners can retry. Not needed after the final step, which leads into the quick check. Enforced by a content test | M3a |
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
- [ ] Manual design and accessibility pass in a browser (keyboard path through the roadmap, both themes, 320px). Recommended before M2 starts.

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
- Deferred: Google and GitHub OAuth (D5; needs provider apps and a callback route), profile editing (M6).

Verification:
- Unit tests: 48 (schemas, redirect allow-list, levels, roadmap).
- Database tests: 10, `npm run test:db` against the local stack (own-row access, no cross-user reads or writes, protected columns, no insert/delete, time-zone and name validation, sanitised sign-up metadata, cascade delete). Not in CI yet (needs Docker; planned for M8).
- Manual, production build in Chrome: sign-up validation errors, sign-up, confirmation email (Mailpit), link sign-in, account menu, sign-out, wrong and correct password, `next` redirect. curl: invalid, reused and open-redirect links rejected; signed-in visit to `/sign-in` redirects.
- Not exercised in the browser: submitting the new-password form after a recovery email (the link handler and the expired-link page were checked).

**Before deploying:** add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to Vercel, push the migration to the hosted project (`supabase link`, `supabase db push`), copy the three email templates and the auth settings into the dashboard, and configure SMTP.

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

### M4: XP, levels and streaks, live (M)

Goal: stats become real and rewarding.

- `xp_events` and `learner_stats` tables + RLS (read own only).
- Extend `complete_node` to award XP with an idempotency key, update totals, crystals (1 per 10 XP) and streak in the same transaction using the profile time zone; return level-up and streak-milestone flags.
- Review XP (2 XP, max 5 per day) for re-completing.
- Celebration UI: lesson-complete screen (XP gained, level progress, Spascle cheer), level-up and streak milestone moments; skippable; reduced-motion safe.
- Stats bar and level card read real values.

Done when: XP cannot be forged (direct inserts fail under RLS; tested); streak rollover tested across time zones and a DST change; level-up shows exactly once.

### M5: Daily quests and crystals (M)

- `daily_quests` (generated deterministically per user and local date) and quest progress updated inside the award path.
- Track "run code" events through a rate-limited Server Action (only quest progress, never XP).
- `/quests` page; daily quests card live.
- Spend crystals on streak freezes (max 2 held).

Done when: refreshing never rerolls quests; quest rewards are granted once; streak freeze is consumed correctly on a missed day.

### M6: Achievements and profile (M)

- `achievements` definitions (seeded) and `user_achievements`; unlocks checked in the award path.
- `/profile` page: display name, time zone, scientific context (moves the local preference to the account when signed in), stats, badges, league opt-out, account deletion.
- Unlock toast and badge art in the design system.

Done when: each achievement in mechanics §8 unlocks from its real trigger; a user can change and delete their own profile only.

### M7: Leagues (L)

- Revisit D3 first.
- Weekly cohorts (up to 30), weekly XP view, scheduled weekly rollover (Supabase cron / Edge Function) with promotion and demotion.
- `/leagues` page, read-only leaderboard exposing display name and weekly XP only.
- Display-name moderation and opt-out respected.

Done when: rollover tested on a fixture week; opted-out users never appear in cohorts; leaderboard leaks no other fields.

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

## 5. Traceability

| Requirement | Milestone |
|---|---|
| FR-080 registration, FR-081 sign in/out, FR-082 status, FR-083 avatar | M2 |
| FR-084 persistent progress, FR-085 lesson completion | M3 |
| Mechanics §1 XP, §2 levels, §3 streaks, §4 crystals | M4 (crystal spending M5) |
| Mechanics §6 quests | M5 |
| Mechanics §8 achievements | M6 |
| Mechanics §7 leagues | M7 |
