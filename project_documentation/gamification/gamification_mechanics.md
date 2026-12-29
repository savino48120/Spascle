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
  available. Freezes are earned at every 7th streak day or bought for 20 crystals,
  max 2 held. Each covers one missed day and is used up automatically on the next
  counted day; if there aren't enough to cover the gap, none are used and the
  streak restarts at 1.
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

Three quests a day, chosen deterministically per user per local date (seeded by
`user_id + local_date + slot`) and stored on first use, so refreshing never
rerolls them. Quests reward **crystals, not XP** (built in M5).

| Slot | Quest | Target | Reward |
|---|---|---|---|
| 1 | Earn XP | 20 / 30 / 50 XP | 5 / 10 / 15 crystals |
| 2 | Complete lessons | 1 / 2 / 3 | 5 / 10 / 15 crystals |
| 3 | Run code in any editor | 3 runs | 5 crystals |
| 3 | Pass a coding exercise | 1 | 10 crystals |
| 3 | Ace a knowledge check first try | 1 | 10 crystals |

Slot 3 picks one of its three. "Pass an exercise first try" from the original
pool became "pass a coding exercise": the browser doesn't report exercise
attempts yet. Code runs count at most once every 3 seconds and never give XP.

## 7. Leagues (Phase 5)

Weekly cohorts of up to 30 learners, ranked by XP earned that week.
League tiers are named after metals: **Copper → Bronze → Silver → Gold →
Platinum → Titanium → Palladium**.

- Top 7 promote, bottom 5 demote (none demote from Copper).
- Learners can opt out of leagues and still keep XP and streaks.

Built in M7:

- **Week:** Monday 00:00 to Monday 00:00 UTC, the same for everyone in a cohort.
- **Joining:** the first XP of the week places a learner in the newest open cohort of
  their tier, or a new one when it holds 30. Everyone starts in Copper.
- **Score:** all XP earned that week (decision D3, revisited: every XP source is
  once per node or capped per day, so fake passes can claim the course's XP only once).
- **Ties:** whoever joined the cohort first ranks higher.
- **Rollover:** a scheduled job at 00:05 UTC on Mondays ranks every finished cohort and
  moves tiers. In cohorts smaller than 12 the top 7 still promote first; the bottom 5
  demote only from the ranks left. Learners who skip a week keep their tier.
- **Privacy:** others see a shortened name ("Ada L.") and weekly XP only. Names that look
  like links or emails show as "Learner", and the profile form refuses them. Opting out
  removes the learner from this week's cohort straight away.

## 8. Achievements (built in M6)

| Achievement | Unlock (what the database checks) | Reward |
|---|---|---|
| First Run | Run your first Python program (any counted code run) | 5 crystals |
| Hello, Lab | Complete your first lab (any completed `lab` node) | 20 crystals |
| Array Wrangler | Finish the NumPy lessons (`scientific-python/array-operations/exercise`, the last NumPy step; roadmap order covers the rest) | 15 crystals |
| Plot Twist | Draw your first Matplotlib chart (a run reported with a figure) | 10 crystals |
| Steady Hands | 7-day streak (longest streak, so a broken streak still counts) | 15 crystals |
| Unbreakable | 30-day streak (longest streak) | 50 crystals |

Each achievement unlocks once and pays its crystals once. Unlocks are derived
from stored facts, so they are checked after every completion and code run and
can catch up later (e.g. a learner who reached 7 days before M6 unlocks Steady
Hands on their next completion). Achievements give crystals, not XP. Hello, Lab
can't be earned until the first lab is published.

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
