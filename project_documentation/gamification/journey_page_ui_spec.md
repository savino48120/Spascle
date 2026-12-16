# Journey Page: UI Specification

Route: `/journey` (route group `app/(app)/`)
Status: Phase 1 prototype with demo data (merged). Live data arrives in M3/M4 of
[implementation_plan.md](implementation_plan.md); energy was removed in M1 (D4); unwritten steps show as `coming-soon` nodes.
Last updated: 16 December 2026

## 1. Purpose

The Journey is the learner's home: one screen that answers
"Where am I? What's next? How am I doing?". It shows the Python course as a
winding roadmap of nodes, with Spascle next to the current step and game stats
in a side rail.

## 2. Layout

### Desktop (≥ 1280px, `xl`)
Three columns, like a dashboard:

```
┌────────────┬──────────────────────────────┬──────────────┐
│ App nav    │  Module banner (sticky)      │ Stats bar    │
│ (logo,     │  ── Module title divider ──  │ Level card   │
│ Journey,   │        ● node                │ Daily quests │
│ Practice,  │     ●        Spascle           │ League card  │
│ Quests,    │        ● CURRENT             │              │
│ Leagues,   │            ●                 │              │
│ Profile,   │         🧪 lab               │              │
│ theme)     │  ── next module ──           │              │
└────────────┴──────────────────────────────┴──────────────┘
```

- Left nav: `w-60`, sticky, full height.
- Centre: `max-w-xl`, the roadmap column.
- Right rail: `w-80`, sticky.

### Laptop (1024–1279px, `lg`)
Left nav + centre; right rail moves into a compact stats strip on top of the centre column.

### Tablet and mobile (< 1024px)
- Top bar: logo + compact stats (streak, XP, crystals) + theme toggle.
- Centre roadmap full width.
- Bottom tab bar (fixed) for app navigation: Journey, Practice, Quests, Leagues, Profile.
- Level, quests and league cards appear below the roadmap.

No horizontal overflow at 320px.

## 3. Components

| Component | Location | Type |
|---|---|---|
| `AppSidebarNav` | `components/gamification/app-shell/` | Server (active state from prop) |
| `MobileTabBar` | same | Server |
| `StatsBar` | `components/gamification/stats/` | Server |
| `LevelCard` | same | Server |
| `DailyQuestsCard` | same | Server |
| `LeagueCard` | same | Server |
| `ModuleBanner` | `components/gamification/journey/` | Server |
| `JourneyRoadmap` | same | Server; renders SVG trail + nodes |
| `RoadmapNode` | same | Client (popover on click) |
| `JumpToCurrentButton` | same | Client (scroll into view) |
| `SpascleMascot` | `components/gamification/mascot/` | Server (pure SVG + CSS) |
| `Popover` | `components/ui/popover.tsx` | shadcn/ui primitive on Radix |

## 4. Roadmap rules

- Nodes are ordered: each module's lessons, then exercises where they exist,
  then the module lab.
- Horizontal offset follows a smooth wave (`sin`) so the path winds; the SVG
  trail connects node centres with curves.
- Each module starts with a divider showing its title ("Module 2 · Python Fundamentals").
- Spascle sits beside the current node, on the side opposite the wave offset.
- Locked nodes are buttons that open a popover explaining what unlocks them;
  available and current nodes open a popover with a Start link to the lesson.

## 5. Node visual spec

- Size: 72px coin (64px below `sm`), 3D look via a solid bottom shadow
  (`box-shadow: 0 6px 0 <darker shade>`), pressed state moves down 4px.
- Icons (Lucide): `Check` (completed), `Star` (current), `BookOpen`
  (lesson), `Code` (exercise), `FlaskConical` (lab), `Lock` (locked).
- Current node: pulsing ring + floating "START" bubble above.
- Focus: visible ring from the design system.
- Text alternative: each node's accessible name includes title and state, for
  example "Strings, lesson, completed".

## 6. Motion

| Animation | Where |
|---|---|
| Node `pop-in` with stagger | Roadmap on load |
| `pulse-ring` | Current node |
| `bounce-soft` | "START" bubble |
| `float`, `blink`, `wave` | Spascle |
| `shimmer` | XP progress bars |
| `flame-flicker` | Streak icon when the streak is active |

All disabled under `prefers-reduced-motion: reduce` (global rule in `globals.css`).

## 7. Light and dark mode

Use only design tokens (`bg-surface`, `text-foreground`, `bg-primary`, `bg-success`, ...).
The node "3D" shadow colours are tokens added for this feature:

- `--tk-node-current` / `--tk-node-current-shadow`
- `--tk-node-complete` / `--tk-node-complete-shadow`
- `--tk-node-locked` / `--tk-node-locked-shadow`

## 8. States

| State | Behaviour |
|---|---|
| Loading | `loading.tsx` skeleton: banner + 5 grey nodes |
| Signed out (Phase 2) | Preview roadmap with everything after lesson 1 locked + sign-up card |
| New learner | Spascle waves; first node is current; quests show 0 progress |
| All done | Trophy node at the end; Spascle cheers |
| Error | `error.tsx` with retry, no internal details |

## 9. Accessibility checklist

- Landmarks: `nav` (app nav), `main` (roadmap), `aside` (stats rail).
- Roadmap is an ordered list (`<ol>`) so screen readers hear the sequence.
- Stats have text labels (visually hidden where icons are used).
- Progress bars use `role="progressbar"` with `aria-valuenow/min/max`.
- Colour is never the only state signal (icons + labels).
