# Gamification Mechanics

Status: Draft. Numbers are starting values to tune after real usage data.
Last updated: 16 December 2026
Implemented so far: XP (§1, quest XP in M5), levels (§2), streaks (§3, freezes in M5), crystal earning (§4)
in Postgres (`award_xp`, `complete_node`) with TypeScript display helpers; node states (§9).
Everything else is starter data until the milestones in
[implementation_plan.md](implementation_plan.md).

All values live in code in `project_directory/lib/gamification/` (frontend
display rules) and, from Phase 3, in Postgres functions (authoritative).
Keep the two in sync and treat the database as the source of truth.

## 1. XP (experience points)

XP is earned only for learning actions.

| Action | XP | Notes |
|---|---|---|
| Complete a concept lesson | 10 | First completion only |
| Pass a lesson's coding exercise | 15 | First pass only |
| Pass a knowledge check first try | +5 bonus | |
| Complete a module lab | 40 | |
| Complete a daily quest | 5–20 | Defined per quest |
| Review an already-completed lesson, exercise or lab | 2 | Once per step per day, max 5 reviews per day |

Rules:
- Every award is an `xp_events` row with an **idempotency key**
  (`user_id + source_type + source_id`), so retries never double-count.
- XP is never removed (no XP penalties).

## 2. Levels

Levels follow a gentle curve: XP needed to go from level `n` to `n+1` is
`50 + 25 × (n − 1)`.

| Level | Total XP to reach | Title |
|---|---|---|
| 1 | 0 | Curious Mind |
| 2 | 50 | Lab Assistant |
| 3 | 125 | Junior Researcher |
| 4 | 225 | Research Engineer |
| 5 | 350 | Data Wrangler |
| 6 | 500 | Simulation Specialist |
| 7 | 675 | Principal Investigator |
| 8+ | +25 per level | Lab Director (8), Distinguished Scientist (10+) |

Implementation: `getLevelProgress(totalXp)` in `lib/gamification/levels.ts`
returns `{ level, title, xpIntoLevel, xpForNextLevel, xpToNextLevel }`.

## 3. Streaks

- A day counts when the learner earns **at least 10 XP** that calendar day in
  their **own time zone** (stored on the profile).
- The streak resets to 0 after a full missed day, unless a **streak freeze** is
  available (earned 1 per 7-day streak, hold max 2).
- Milestones at 3, 7, 14, 30, 50, 100 days trigger a celebration and Spascle's
  "cheer" pose.

## 4. Crystals (soft currency)

Crystals fit the materials-science theme (a nod to crystal lattices).

- Earned: 1 per 10 XP, plus quest and achievement rewards.
- Spent on: streak freezes and cosmetic mascot outfits (Phase 4+).
- Never bought with real money in this scope.

## 5. Energy

Removed from the UI in M1 (decision D4). Kept here only as a possible future idea.

Recommendation: **do not limit learning**. The energy counter is displayed in
the prototype only as a design placeholder and should become either:
- removed, or
- a non-blocking "focus" meter that refills by itself and only gates optional
  practice drills, never lessons.

## 6. Daily quests

Three quests a day, chosen deterministically from a pool per user per date
(seeded by `user_id + local_date`), so refreshing doesn't reroll them.

Example pool:

| Quest | Target | Reward |
|---|---|---|
| Earn XP | 20 / 30 / 50 XP | 5 / 10 / 15 crystals |
| Complete lessons | 1 / 2 / 3 | 5 / 10 / 15 crystals |
| Run code in "Try it" | 3 runs | 5 crystals |
| Pass an exercise first try | 1 | 10 crystals |
| Perfect knowledge check | 1 | 10 crystals |

## 7. Leagues (Phase 5)

Weekly cohorts of up to 30 learners, ranked by XP earned that week.
League tiers are named after metals: **Copper → Bronze → Silver → Gold →
Platinum → Titanium → Palladium**.

- Top 7 promote, bottom 5 demote (none demote from Copper).
- Learners can opt out of leagues and still keep XP and streaks.

## 8. Achievements (Phase 4)

| Achievement | Unlock |
|---|---|
| First Run | Run your first Python program |
| Hello, Lab | Complete your first lab |
| Array Wrangler | Finish the NumPy module |
| Plot Twist | Make your first Matplotlib chart |
| Steady Hands | 7-day streak |
| Unbreakable | 30-day streak |

## 9. Roadmap node states

Each lesson, exercise and lab on the Journey is a node:

| State | Meaning | Visual |
|---|---|---|
| `completed` | Done | Success-green coin with check icon |
| `current` | Next recommended step | Plum coin, pulsing ring, "Start"/"Continue" bubble, Spascle nearby |
| `available` | Unlocked but not next | Plum outline coin |
| `locked` | Prerequisites not done | Grey coin with lock icon, not clickable as a link |
| `coming-soon` | Content not written yet | Dashed outline coin with hourglass. Never `current`; skipped so it never blocks later steps |

A module's lab node becomes available when all of that module's lessons are complete.
