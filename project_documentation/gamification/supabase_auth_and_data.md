# Supabase: Authentication and Gamification Data

Status: M2 (auth, profiles) implemented; M3 to M7 planned. See
[implementation_plan.md](implementation_plan.md) and, for the implemented
contracts, [api_contracts.md](../api_contracts.md).
Last updated: 16 December 2026

Follows `project_directory/CLAUDE.md` §19 (Supabase guidelines). Where this
document and CLAUDE.md disagree, CLAUDE.md wins.

## 1. Setup

Packages: `@supabase/supabase-js`, `@supabase/ssr`, `zod` (validation).

```
project_directory/
├── lib/env.ts           # Zod-validated Supabase config (null = accounts off)
├── lib/supabase/
│   ├── server.ts        # createServerClient per request (RSC, actions, route handlers)   [M2]
│   ├── proxy.ts         # updateSession helper used by proxy.ts                            [M2]
│   ├── client.ts        # createBrowserClient, added when a Client Component needs it      [later]
│   └── admin.ts         # server-only secret-key client, added for M7 cron jobs            [later]
├── proxy.ts             # Next.js 16 session refresh (replaces middleware.ts)              [M2]
├── supabase/
│   ├── config.jsonc     # local stack: auth settings, email templates                      [M2]
│   ├── templates/       # confirmation, magic link, recovery emails → /auth/confirm        [M2]
│   ├── migrations/      # versioned SQL                                                    [M2]
│   └── tests/           # *.db.test.ts integration tests (npm run test:db)                 [M2]
└── types/database.types.ts  # generated: npm run db:types                                  [M2]
```

Local development: `npm run db:start` (Docker), copy the URL and publishable
key from `npx supabase status` into `.env.local`, emails appear in Mailpit at
http://127.0.0.1:54324.

Environment variables (add to `.env.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=   # server-only, never NEXT_PUBLIC_
```

Validate them at startup with Zod in `lib/env.ts`.

## 2. Authentication flows

| Flow | Method | Route |
|---|---|---|
| Sign up | Email + password, email verification required | `/sign-up` |
| Sign in | Email + password, or magic link | `/sign-in` |
| Email links | Token hash verified by `verifyOtp` | `/auth/confirm` route handler |
| OAuth | Google, GitHub (ORCID later). **Deferred** (D5) | `/auth/callback` route handler, when added |
| Forgot / reset password | Email link → `/auth/confirm` → `/reset-password` | `/forgot-password` |
| Sign out | Server action → `supabase.auth.signOut()` → redirect `/` | |

Rules:
- Server-side identity checks use `supabase.auth.getClaims()`; use `getUser()`
  when a fresh record is required. Never trust `getSession()` alone on the server.
- Auth forms: shadcn `Input`/`Label`, `useActionState`, Zod schemas in
  `lib/validations/auth.ts` enforced by the Server Actions, rate-limited by
  Supabase Auth settings.
- Redirect targets after sign-in are validated against an allow-list of
  internal paths (no open redirects).

## 3. Schema (Phase 2–5)

All tables `snake_case`, RLS **enabled** on every table.

```sql
-- Phase 2 (implemented: supabase/migrations/20261216000000_create_profiles.sql,
-- which also adds updated_at, column-level update grants and a time-zone check)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 32),
  time_zone text not null default 'UTC',
  scientific_context text not null default 'materials-science',
  is_league_opt_out boolean not null default false,
  created_at timestamptz not null default now()
);

-- Phase 3
create table public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  course_slug text not null,
  module_slug text not null,
  node_slug text not null,            -- lesson slug, '<lesson>/exercise' or 'lab'
  node_type text not null check (node_type in ('lesson', 'exercise', 'lab')),
  completed_at timestamptz not null default now(),
  primary key (user_id, course_slug, module_slug, node_slug)
);

create table public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  source_type text not null check (source_type in ('lesson', 'exercise', 'lab', 'quest', 'review', 'bonus')),
  source_id text not null,
  amount integer not null check (amount > 0 and amount <= 100),
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index xp_events_user_created_idx on public.xp_events (user_id, created_at desc);

create table public.learner_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  crystals integer not null default 0 check (crystals >= 0),
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  streak_freezes integer not null default 0 check (streak_freezes between 0 and 2),
  last_active_date date,
  updated_at timestamptz not null default now()
);

-- Phase 4: daily_quests, quest_progress, achievements, user_achievements
-- Phase 5 (built in M7): league_cohorts, league_memberships, learner_stats.league_tier;
-- weekly XP is computed from xp_events by weekly_xp(), not stored
```

## 4. Row Level Security

```sql
alter table public.profiles enable row level security;
create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

alter table public.lesson_progress enable row level security;
create policy "lesson_progress: read own" on public.lesson_progress
  for select to authenticated using ((select auth.uid()) = user_id);
-- No insert/update/delete policies: writes only via complete_lesson().

alter table public.xp_events enable row level security;
create policy "xp_events: read own" on public.xp_events
  for select to authenticated using ((select auth.uid()) = user_id);

alter table public.learner_stats enable row level security;
create policy "learner_stats: read own" on public.learner_stats
  for select to authenticated using ((select auth.uid()) = user_id);
```

Learners can **read** their own progress but cannot write XP or stats directly.

## 5. Server-authoritative progress

Writes go through Postgres functions called from Server Actions:

```sql
-- complete_node(course, module, node, node_type)
--   security definer, set search_path = ''
--   1. user_id := auth.uid(); raise if null
--   2. validate node exists in the published course catalogue table
--   3. validate prerequisites are complete (no skipping locked nodes)
--   4. insert lesson_progress on conflict do nothing
--   5. if inserted: insert xp_events with idempotency key, update learner_stats
--      (total_xp, crystals, streak by profile time zone) in the same transaction
--   6. return new stats + any level-up / streak milestone flags
```

- Exercise passes: learner code runs in the browser (Pyodide), so the server
  cannot re-check output today. MVP (decision D3): accept the client-reported
  pass, with node validation, prerequisites, idempotency and rate limiting in
  `complete_node`. Revisited for leagues (M7, 29 Dec 2026): all XP counts,
  because every source is once per node or capped per day (see the leagues
  migration header). Revisit if the course grows a lot or cheating shows up.
- Step 2 ("validate node exists") needs a `course_nodes` catalogue table,
  seeded from `data/python-course.ts` and `data/coding-exercises/` by a script
  (M3). The TypeScript files stay the content source of truth.
- `revoke execute ... from anon`; grant to `authenticated` only.
- Server Actions validate input with Zod and check the user with `getClaims()`
  before calling the function.

## 6. Migrating demo data

Phase 1 uses `data/gamification/demo-learner.ts`. In Phase 3 it is replaced by
`services/gamification/get-journey-state.ts`, which returns the **same**
`JourneyState` type from `types/gamification.ts`, so UI components don't change.

## 7. Testing

- RLS: two test users; user A cannot read or write user B's rows.
- `complete_node`: idempotent (twice → one XP event), rejects locked nodes,
  rejects anonymous calls.
- Streak rollover across time zones and DST changes.
- Auth flows end-to-end with Playwright against a local Supabase (`supabase start`).
