# SPASCLE: Project Structure and Customisation Guide

Status: Living document. Update it whenever folders, routes or conventions change.
Last updated: 16 December 2026 (branch `feat/gamification`)

This is the map of the codebase: what lives where, why, and which file to edit
when you want to change something. Coding rules live in
`project_directory/CLAUDE.md`; product and design decisions live in the other
documents in this folder (see §10).

---

## 1. At a glance

| Item | Value |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, `cacheComponents`, `partialPrefetching`) |
| UI | React 19, Tailwind CSS v4, shadcn/ui primitives (Radix via `radix-ui`), Lucide icons |
| Language | TypeScript (strict) |
| Code execution | Pyodide 314 in a Web Worker: learner Python runs in the browser |
| Backend | Supabase: Auth and Postgres with RLS (`profiles` so far). Local stack via Docker; see `gamification/supabase_auth_and_data.md` |
| Content | Static TypeScript files in `project_directory/data/` |
| Tests | Vitest, co-located `*.test.ts` (config: `vitest.config.mts`) |
| CI | GitHub Actions: lint, type check, unit tests, build on every PR and on pushes to `main`/`develop` |
| Package manager | npm (`package-lock.json`), Node version in `.nvmrc` |

Commands (run inside `project_directory/`):

```bash
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck  # next typegen && tsc --noEmit
npm test           # Vitest unit tests
npm run db:start   # local Supabase (Docker); db:stop, db:reset
npm run db:types   # regenerate types/database.types.ts after a migration
npm run test:db    # database integration tests (needs db:start)
npm run build
```

---

## 2. Repository layout

```text
Spascle/
├── README.md                     Project summary (formerly "Prosca")
├── .github/
│   ├── workflows/                CI (lint, type check, build)
│   ├── dependabot.yml            Weekly dependency + Actions updates
│   └── pull_request_template.md
├── project_documentation/        Product, design and technical documents (this file)
│   └── gamification/             Gamification specs and the implementation plan
└── project_directory/            The Next.js application
```

### 2.1 The application (`project_directory/`)

```text
project_directory/
├── app/                  Routes (App Router). See §3
├── components/           React components, grouped by responsibility. See §4
├── data/                 Static course content and demo fixtures. See §5
├── hooks/                Client hooks (theme, learning preferences)
├── lib/                  Pure helpers, constants and browser utilities. See §6
├── services/             Data access and Server Actions the pages call. See §6.3
├── supabase/             Local config, email templates, migrations, DB tests. See §6.5
├── proxy.ts              Refreshes the auth session on each request
├── types/                Shared TypeScript types. See §6.4
├── styles/tokens.css     Raw design tokens, light + dark. See §7
├── public/               Static files: images, Pyodide worker
├── .claude/agents/       Project sub-agents (gamification-ui, supabase-backend)
├── CLAUDE.md             Coding standards for humans and agents (source of truth)
├── AGENTS.md             Next.js-generated agent notes (rewritten by `next dev`)
├── EXTERNAL_TOOLS.txt    Every external package and CDN in use
├── components.json       shadcn/ui configuration
├── next.config.ts        Next.js configuration
└── eslint.config.mjs     Lint rules
```

Planned additions: a browser Supabase client when a Client Component needs
one, an admin client for scheduled jobs (M7), Playwright end-to-end tests (M8).

---

## 3. Routes (`app/`)

Two route groups give two different shells without affecting URLs.

| URL | File | Shell | Notes |
|---|---|---|---|
| `/` | `app/(marketing)/page.tsx` | Marketing (`(marketing)/layout.tsx`: landing header + footer) | Landing page (SCR-001) |
| `/journey` | `app/(app)/journey/page.tsx` | Gamified app shell (`(app)/layout.tsx`: sidebar on `lg+`, bottom tab bar below) | Roadmap, stats, quests. Starter values until M3; guests see a sign-up prompt. `noindex` |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | `app/(auth)/*/page.tsx` | Auth shell (`(auth)/layout.tsx`: full-page plum lattice background; on `lg+` the illustration on the left and decorations behind a frosted-glass form card on the right; background and form only below `lg`) | Forms post to Server Actions in `services/auth/actions.ts` |
| `/auth/confirm` | `app/auth/confirm/route.ts` | Route handler | Verifies email links, then redirects |
| `/learn/python` | `app/learn/python/(course)/page.tsx` | Course shell (`(course)/layout.tsx`: header + course sidebar) | Course overview |
| `/learn/python/labs` | `app/learn/python/(course)/labs/page.tsx` | Course shell | Labs placeholder |
| `/learn/python/[moduleSlug]/[lessonSlug]` | `app/learn/python/(player)/[moduleSlug]/[lessonSlug]/page.tsx` | Lesson player (`(player)/layout.tsx`: full screen, no header) | Lesson in steps, or the module lab when `lessonSlug === "lab"` (`LAB_SLUG`) |
| `/learn/python/[moduleSlug]/[lessonSlug]/exercise` | `.../exercise/page.tsx` | Lesson player | Coding exercise: problem left, editor right |

Other files in `app/`:

| File | Purpose |
|---|---|
| `layout.tsx` | Root layout: fonts, metadata, theme script, analytics |
| `globals.css` | Tailwind import and `@theme` mapping of tokens to utilities (acts as the Tailwind config) |
| `not-found.tsx` | 404 page |
| `icon.svg`, `favicon.ico`, `apple-icon.png` | Icons |
| `(app)/journey/loading.tsx`, `error.tsx` | Journey loading skeleton and error boundary |

Route-local components sit next to their page when only that route uses them
(`lesson-view.tsx`, `lab-view.tsx`, `exercise-view.tsx`).

**Lesson player (decision D10).** Lessons are split into steps at each `heading` block by
`lib/lesson-steps.ts`. Each step is rendered on the server and handed to the client
`LessonPlayer`, which shows one at a time (all stay in the HTML). The account menu and the
guest sign-up prompt read cookies, so they are passed into the cached views as slots
(`player-account-slots.tsx`). To change how lessons are split, edit `splitLessonIntoSteps`
and its tests.

**Checkpoints (decision D11).** A lesson's optional `checkpoints` array (in `data/lessons/`)
holds one-question checks, each with `afterStep` set to the heading of the step it follows.
`buildLessonStages` slots them in. The content test fails when a lesson has two
reading-heavy steps in a row (no runnable code, or `LESSON_STEP_RULES.longStepWordCount`+
words) without a checkpoint, so when you add or lengthen lesson text, run `npm test` and add
a checkpoint where it asks.

To change the celebration, edit `celebration-dialog.tsx` (Spascle's `cheer` pose lives in
`spascle-mascot.tsx`).

**Rule:** never hard-code a URL. Add it to `ROUTES` in
`lib/constants/routes.ts` and link through it.

---

## 4. Components (`components/`)

| Folder | Responsibility | Key files |
|---|---|---|
| `ui/` | shadcn/ui primitives, customised to the design system. Shared by every feature | `button`, `icon-button`, `card`, `badge`, `alert`, `select`, `sheet`, `tabs`, `popover`, `container` |
| `layout/` | Site-wide chrome | `landing-header`, `learning-header`, `site-footer`, `site-logo`, `skip-link` |
| `theme/` | Light/dark theme | `theme-script` (pre-paint), `theme-sync`, `theme-toggle` |
| `shared/` | Reusable app-wide pieces | `code-window`, `empty-state`, `back-button`, `brand-pattern`, `python-logo`, `context-icons`, `under-construction-notice`, `google-analytics` |
| `landing/` | Landing-page sections | `hero-section`, `features-section`, `pathway-section`, `contexts-section`, `cta-section`, ... |
| `learning/code-editor/` | Monaco editor + Pyodide runner UI | `monaco-python-editor`, `try-it-editor`, `run-output` |
| `learning/context/` | Scientific-context selectors (global and per lesson) | `global-context-select`, `lesson-context-select`, `lesson-context` |
| `learning/lesson/` | Lesson rendering | `lesson-blocks`, `rich-text`, `code-example`, `knowledge-check`, `lesson-navigation` |
| `learning/exercise/` | Exercise workspace | `coding-exercise-workspace`, `exercise-variant-switch` |
| `learning/navigation/` | Course navigation | `course-sidebar`, `mobile-course-nav` |
| `learning/player/` | Lesson player (M3a): top bar, steps, practice panel, celebration | `lesson-player`, `exercise-player`, `player-top-bar`, `practice-panel`, `celebration-dialog`, `celebration-account-prompt`, `player-account-slots`, `exercise-completion`, `player-skeleton` |
| `gamification/app-shell/` | Gamified shell navigation | `app-nav-items.ts` (single source for nav entries), `app-sidebar-nav`, `mobile-tab-bar` |
| `gamification/journey/` | Roadmap | `journey-roadmap`, `roadmap-node`, `module-banner`, `jump-to-current-button` |
| `gamification/mascot/` | Spascle mascot (inline SVG, poses) | `spascle-mascot` |
| `gamification/stats/` | Stat widgets | `stats-bar`, `level-card`, `daily-quests-card`, `league-card`, `progress-bar` |
| `auth/` | Auth forms and account menu | `sign-in-form`, `sign-up-form`, `forgot-password-form`, `reset-password-form`, `form-field`, `form-message`, `submit-button`, `auth-card`, `auth-showcase` (`AuthBackdrop`, `AuthIllustration`, `AuthFormDecorations`), `user-menu` (server; wrap in `Suspense`) |

Server vs client: components are Server Components unless they start with
`"use client"`. Interactive leaves (editors, toggles, popovers, the
jump-to-current button) are client components; pages and layouts stay on the server.

---

## 5. Content and data (`data/`)

| File | Contents |
|---|---|
| `python-course.ts` | Course outline: modules (slug, title, order, `hasLab`) and lesson titles. Slugs are generated from titles |
| `lessons/module-*.ts`, `lessons/index.ts` | Lesson bodies as typed blocks; `getLessonContent()` looks them up |
| `coding-exercises/module-*.ts`, `index.ts` | Exercises: starter code, expected output, variants; `getCodingExercise()` |
| `context-examples.ts` | Per-field code examples (materials science, chemistry, ...) |
| `gamification/starter-learner.ts` | Starter stats, quests and league for learners with no saved progress (guests and new accounts) |

`lib/course.ts` derives lookups from these (`findLessonLocation`,
`getExerciseLessonKeys`, `getPublishedLessonKeys`, static params).

---

## 6. Logic layers

### 6.1 `lib/`

| File | Purpose |
|---|---|
| `constants/routes.ts` | `ROUTES`, `LAB_SLUG`, landing anchors |
| `constants/site.ts` | Site name, nav links, CTAs, feature flags such as `IS_LEARNING_AD_RAIL_VISIBLE` |
| `constants/contexts.ts` | Scientific contexts and the default |
| `course.ts` | Course lookups, static-param helpers, published lessons and labs (`getPublishedLabModuleSlugs`: add a module slug when its lab is written) |
| `lesson-content.ts` | Lesson helpers (contexts used by a lesson) |
| `python-runner.ts` | Pyodide worker client: `runPython`, `preloadPython`, timeouts |
| `exercise-check.ts` | `isExpectedOutput`: compares program output with the expected answer |
| `highlight-python.ts` | Lightweight Python tokeniser for static code blocks |
| `theme.ts`, `local-preference.ts` | Theme store; generic localStorage-backed preference hook factory |
| `gamification/levels.ts` | Level curve and titles: `getLevelProgress(totalXp)` |
| `gamification/roadmap.ts` | `buildRoadmapSections` (node states incl. `coming-soon`), `hasCompletedCourse`, `findActiveSection`, `layoutRoadmapTrack` (winding path geometry), `NODE_XP_REWARD`. Tests in `roadmap.test.ts` |
| `utils.ts` | `cn()` class merger |
| `env.ts` | `getSupabaseConfig()`: validated Supabase settings, or `null` when accounts are off |
| `supabase/server.ts`, `supabase/proxy.ts` | Per-request server client; session refresh for `proxy.ts` |
| `auth/redirect.ts` | `getSafeRedirectPath`: allow-list for post-auth redirects (open-redirect guard) |
| `auth/form-state.ts` | `AuthFormState` returned by auth actions |
| `validations/auth.ts` | Zod schemas for every auth form |

### 6.2 `hooks/`

`use-theme.ts`, `use-learning-preferences.ts` (global scientific context, editor theme).

### 6.3 `services/`

Server-side functions that pages call to get data. A page never reads
`data/` fixtures or the database directly when a service exists.

| File | Returns |
|---|---|
| `gamification/get-journey-state.ts` | `JourneyState` for `/journey`: profile name and guest flag now, progress from M3, **same return type** |
| `auth/get-current-user.ts` | `getCurrentUser()`: verified user from `getClaims()`, memoised per request |
| `auth/actions.ts` | Auth Server Actions (`"use server"`): sign up/in/out, magic link, password reset. Contracts in `api_contracts.md` |
| `profile/get-current-profile.ts` | `getCurrentProfile()`: the learner's `profiles` row |

### 6.4 `types/`

| File | Types |
|---|---|
| `content.ts` | Course, module, lesson outline |
| `lesson.ts` | Lesson blocks, exercises, context examples |
| `gamification.ts` | `JourneyState` (the UI contract), `RoadmapNode`, `LearnerStats`, `DailyQuest`, `LeagueStanding`, `LevelProgress` |
| `database.types.ts` | **Generated** by `npm run db:types`. Never edit by hand |

### 6.5 `supabase/`

| Path | Purpose |
|---|---|
| `config.jsonc` | Local stack settings (auth rules, redirect URLs, email templates). Mirror changes in the hosted dashboard |
| `templates/*.html` | Confirmation, magic-link and recovery emails; all link to `/auth/confirm` |
| `migrations/*.sql` | Schema, RLS and functions, applied in filename order |
| `tests/*.db.test.ts` | Integration tests against the local stack; `local-supabase.ts` reads keys from `supabase status` |

---

## 7. Design system

| Layer | File | Notes |
|---|---|---|
| Raw tokens | `styles/tokens.css` | `--tk-*` variables, one set per theme, including gamification colours (XP, streak, crystal, node states) |
| Tailwind mapping | `app/globals.css` | `@theme` maps tokens to utilities; gamification keyframes and `prefers-reduced-motion` guards |
| Primitives | `components/ui/` | shadcn/ui, already customised: never overwrite with `npx shadcn add --overwrite` |
| Specs | `ui_specification.md`, `gamification/journey_page_ui_spec.md`, `gamification/mascot_specification.md` | |

Theme: `<html data-theme="light|dark">`, set before paint from
`localStorage["spascle-theme"]`. Use `text-primary-emphasis` for plum text; never white text on gold.
The utility cheat sheet is in `project_directory/README.md`.

---

## 8. Customisation recipes

| I want to... | Edit |
|---|---|
| Change brand colours or add a colour | `styles/tokens.css` (both themes), then expose it in `app/globals.css` `@theme` |
| Change fonts | `app/layout.tsx` (Next font loaders) and the type scale in `globals.css` |
| Add or rename a module or lesson | `data/python-course.ts`; add the body in `data/lessons/module-*.ts` and register it in `data/lessons/index.ts`. Journey nodes update automatically |
| Add a coding exercise | `data/coding-exercises/module-*.ts` and `index.ts`. The roadmap adds an exercise node after its lesson automatically |
| Give a module a lab | `hasLab` in `data/python-course.ts`; lab content in the lab view; add the slug to `getPublishedLabModuleSlugs()` so the Journey stops showing it as "coming soon" |
| Add a route | Page under `app/`, entry in `ROUTES`, link via `ROUTES` |
| Add a gamified-app nav item (sidebar + tab bar) | `components/gamification/app-shell/app-nav-items.ts`. `href: null` shows "Soon"; at most five `isInTabBar` items |
| Change XP per node | `NODE_XP_REWARD` in `lib/gamification/roadmap.ts` and `gamification_mechanics.md` §1 (from Milestone 4 the database value is authoritative) |
| Change level curve or titles | `lib/gamification/levels.ts` and `gamification_mechanics.md` §2 |
| Change roadmap shape (spacing, wave) | `ROADMAP_TRACK` and `layoutRoadmapTrack` in `lib/gamification/roadmap.ts` |
| Change node look per state | `components/gamification/journey/roadmap-node.tsx` (+ node tokens) |
| Change the auth pages' illustration | `components/auth/auth-showcase.tsx` (background lattices, left illustration and copy, shapes behind the form); glass card in `auth-card.tsx` |
| Change the mascot | `components/gamification/mascot/spascle-mascot.tsx`; keep the props in `mascot_specification.md` |
| Change demo learner data | `data/gamification/demo-learner.ts` |
| Add a shadcn component | `npx shadcn add <name>` (no overwrite), then restyle with tokens |
| Add a scientific context | `lib/constants/contexts.ts`, `components/shared/context-icons.ts`, examples in `data/` |
| Toggle a site feature flag | `lib/constants/site.ts` |
| Add an external package or CDN | Install, then record it in `EXTERNAL_TOOLS.txt` |
| Add a unit test | `something.test.ts` next to the file it tests; run `npm test` |
| Change the database | New file in `supabase/migrations/` (`npx supabase migration new <name>`), `npm run db:reset`, `npm run db:types`, add a test in `supabase/tests/` |
| Change auth rules (password length, confirmations) | `supabase/config.jsonc` + the hosted dashboard, and `lib/validations/auth.ts` |
| Change an auth email | `supabase/templates/` + the hosted dashboard |
| Allow a new post-sign-in destination | `ALLOWED_REDIRECT_PREFIXES` in `lib/auth/redirect.ts` (+ its test) |
| Show the account menu somewhere new | Render `<UserMenu />` inside `<Suspense fallback={<UserMenuFallback />}>` |

---

## 9. Conventions (summary of CLAUDE.md)

- Server Components by default; `"use client"` only for interactive leaves.
- Files `kebab-case.tsx`, components `PascalCase`, variables `camelCase`, constants `UPPER_SNAKE_CASE`, booleans `is/has`.
- Styling with Tailwind utilities backed by tokens, `cn()` for merging, CVA for variants.
- JSDoc on exported functions and non-obvious components.
- Data flows `data/` or database → `services/` → page (Server Component) → components via props.
- Security rules for Supabase (RLS on every table, `getClaims()` on the server, no secrets in `NEXT_PUBLIC_`) are in CLAUDE.md §11 and §19.

### Branching

- `main`: released code. `feat/gamification`: integration branch for all gamification milestones; it is not merged to `main` until the release decision.
- One branch per milestone off `feat/gamification` (for example `feat/gamification-m2-auth`), merged back with a PR so CI runs on each step.
- `develop` exists but is stale; treat `main` as the base.

---

## 10. Document map

| Document | Use it for |
|---|---|
| `product_requirement_doc.md` | Why SPASCLE exists, audience, MVP scope |
| `software_requirement_specification.md` | Numbered functional requirements (FR-xxx), releases |
| `information_architecture.md` | Site map, navigation, user flows |
| `ux_specification.md`, `ui_specification.md` | Experience and visual design system |
| `database_design.md` | Content data model (courses, lessons, exercises, labs) |
| `api_contracts.md` | Server Actions, route handlers and database access rules |
| `gamification/README.md` | Index of the gamification documents |
| `gamification/implementation_plan.md` | **Milestone plan for building the gamification for real** |
| `PROJECT_STRUCTURE.md` | This file |
