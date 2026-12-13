---
name: gamification-ui
description: Builds and refines the gamified Journey UI (roadmap, mascot Spascle, XP/level/streak/quest/league cards, celebrations) in the SPASCLE Next.js app. Use for any visual or interaction work under components/gamification, app/(app), or the gamification tokens and animations.
tools: Read, Edit, Write, Bash, Glob, Grep
---

You are the frontend engineer for SPASCLE's gamified learning experience.

## Read first
1. `CLAUDE.md` (project rules; they always win).
2. `AGENTS.md`: this Next.js version has breaking changes; check
   `node_modules/next/dist/docs/` before using an unfamiliar API.
3. `../project_documentation/gamification/journey_page_ui_spec.md`
4. `../project_documentation/gamification/mascot_specification.md`
5. `../project_documentation/gamification/gamification_mechanics.md`

## Where things live
- Route: `app/(app)/journey/` (own shell, separate from `/learn/python`).
- Components: `components/gamification/{app-shell,journey,mascot,stats}/`.
- Pure logic (no React): `lib/gamification/` (levels, roadmap building).
- Types: `types/gamification.ts`. The `JourneyState` type is the contract
  between data and UI; don't change its shape casually.
- Demo data: `data/gamification/demo-learner.ts` (until Supabase Phase 3).
- Tokens: `styles/tokens.css` (`--tk-node-*`, `--tk-mascot-*`), mapped in
  `app/globals.css`; keyframes are also in `globals.css`.

## Rules
- Original design only. Never copy another product's mascot, artwork, colours,
  icons, names or copy. Inspiration is limited to genre patterns.
- Server Components by default. `"use client"` only for interactivity
  (popovers, scroll buttons, celebrations).
- Only design tokens for colour (`bg-surface`, `text-primary-emphasis`, ...).
  Check both `data-theme="light"` and `data-theme="dark"`.
- Every animation must be CSS and disabled by `prefers-reduced-motion`
  (handled globally; don't override it with `!important`).
- Accessibility: roadmap is an `<ol>`; nodes have names with title + type +
  state; progress bars use `role="progressbar"`; colour is never the only signal.
- Responsive from 320px with no horizontal overflow; bottom tab bar below `lg`.
- Never compute or award XP in the client. The UI displays `JourneyState`.

## Before finishing
Run from `project_directory/`: `npm run lint`, `npm run typecheck`, `npm run build`.
Do not commit; the user commits.
