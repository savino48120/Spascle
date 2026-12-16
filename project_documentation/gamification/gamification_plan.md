# Gamification Plan

Status: Phase 1 done (merged in PR #11). Delivery schedule now lives in
[implementation_plan.md](implementation_plan.md).
Owner: Product / Frontend
Last updated: 16 December 2026

## 1. Why

SPASCLE teaches scientific programming to scientists who are often busy and
new to code. The current course is a well-structured but passive list of
lessons. Gamification aims to:

1. **Build a habit**: short daily sessions, kept going by streaks and quests.
2. **Make progress visible**: a roadmap that shows where you are and what is next.
3. **Reward real learning**: XP is earned for completing lessons, passing
   exercises and labs, not for clicking around.
4. **Give SPASCLE a personality**: a recognisable mascot, Spascle, the lab-coated
   engineer who guides learners.

## 2. Principles

- **Learning first.** Game mechanics support the curriculum and never replace it.
  Every XP point maps to a learning action.
- **Kind, not punishing.** No shaming copy, no dark patterns. Losing a streak
  is gentle; "energy" never blocks a learner from reading lessons.
- **Server-authoritative.** XP, streaks and league scores are computed and
  stored on the server (Supabase + RLS). The browser only *displays* them.
- **Accessible motion.** Every animation honours `prefers-reduced-motion`.
  No information is conveyed only by colour or only by animation.
- **Original identity.** Inspired by genre patterns; nothing copied (see README).
- **Design system as source of truth.** Plum primary, gold secondary, existing
  tokens, light and dark themes.

## 3. Feature overview

| Feature | Summary | Phase |
|---|---|---|
| Journey page | Winding roadmap of the Python course, module banners, node states, mascot | 1 |
| Mascot (Spascle) | SVG character with idle/cheer/think poses and CSS animations | 1 |
| Stats bar | Streak, XP, crystals (energy removed, D4) | 1 (demo data) → 3 (live) |
| Level card | Level, title, XP to next level | 1 (demo) → 3 |
| Daily quests | 3 rotating daily goals with progress | 1 (demo) → 4 |
| League card | Weekly XP league, promotion/demotion | 1 (teaser) → 5 |
| Authentication | Supabase Auth: email + password, magic link, OAuth (Google, GitHub) | 2 |
| Progress persistence | Lesson completion, XP events, streaks | 3 |
| Celebrations | Lesson-complete screen, level-up, streak milestones, confetti | 3 |
| Achievements | Badges for milestones ("First Run", "Array Wrangler", ...) | 4 |
| Leaderboards | Weekly leagues named after metals | 5 |

## 4. Phased delivery

> Superseded for scheduling by [implementation_plan.md](implementation_plan.md),
> which splits these phases into milestones M0 to M8. Phase 1 is complete.
> Phase mapping: 1 → M0/M1, 2 → M2, 3 → M3/M4, 4 → M5/M6, 5 → M7.

### Phase 1: Journey prototype (done, PR #11)
- Documentation in this folder and agent guides in `.claude/agents/`.
- `/journey` route with its own app shell (left nav, centre roadmap, right rail).
- Original mascot as an inline SVG component.
- Demo learner progress from a typed static fixture. No backend.
- Light and dark mode, responsive from 320px to wide desktop.
- **Exit criteria:** design review sign-off on look and feel; lint, type check
  and build pass in CI.

### Phase 2: Supabase authentication
- Add `@supabase/supabase-js` and `@supabase/ssr`; browser and server clients
  in `lib/supabase/`; session refresh in `proxy.ts` (Next.js 16).
- Sign up, sign in, sign out, password reset, email verification.
- `profiles` table with RLS; protected `/journey` (signed-out users see a
  preview with a sign-up call to action).
- **Exit criteria:** auth flows tested; RLS tested with two users.

### Phase 3: Progress, XP and streaks (live)
- Tables: `lesson_progress`, `xp_events`, `learner_stats`.
- `award_xp` and `complete_lesson` Postgres functions (security definer,
  validated input) so the client can't grant itself XP.
- Journey reads real progress; celebration screens after lessons.
- **Exit criteria:** XP cannot be forged from the client (tested); streak
  rollover tested across time zones.

### Phase 4: Quests and achievements
- Daily quest generation (deterministic per user per day), quest progress
  updated by the same server functions that award XP.
- Achievement definitions and unlocks.

### Phase 5: Leagues and leaderboards
- Weekly cohorts of ~30 learners, promotion/demotion, read-only leaderboard view.
- Requires moderation of display names and an opt-out.

## 5. Out of scope (for now)

- Paid subscriptions, shop purchases with real money, ads.
- Social features beyond leagues (friends, chat).
- Native mobile apps.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Gamification distracts from learning | XP only for learning actions; keep celebrations short and skippable |
| XP cheating | Server-side award functions, RLS, idempotency keys, rate limits |
| Motion sickness / accessibility | `prefers-reduced-motion`, no flashing, contrast checked in both themes |
| Looking like a clone | Original mascot, palette and naming; design review against the README rule |
| Streak anxiety | Streak freeze, gentle copy, no notifications without opt-in |

## 7. Open questions

1. ~~Mascot name~~ Resolved: the mascot is named **Spascle**.
2. Should the Journey replace `/learn/python` as the course home, or sit alongside it?
   (Decided: alongside, linked both ways. D1.)
3. Which OAuth providers matter most to the audience (Google, GitHub, ORCID)? (D5)
4. Is "energy" wanted at all, or only streaks and XP? (Recommendation: start
   without energy limits; keep the counter as a future idea. Decided: removed from the UI in M1, D4.)
6. How are exercise passes trusted when code runs in the browser? (D3)
7. Can signed-out visitors use the Journey? (D2)
5. Do leagues need institution-level cohorts (for example, a university class)?
