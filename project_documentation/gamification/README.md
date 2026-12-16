# SPASCLE Gamification: Documentation Index

Status: **Phase 1 prototype merged to `main`** (PR #11). Functional work continues on
branch `feat/gamification`, milestone by milestone.
Last updated: 16 December 2026

This folder describes the gamified learning experience for SPASCLE: a guided
"Journey" roadmap with a mascot, XP, levels, streaks, quests and leagues, plus
Supabase authentication so progress can be saved per learner.

| Document | What it covers |
|---|---|
| [implementation_plan.md](implementation_plan.md) | **Start here for delivery:** audit of what exists, decisions needed, milestones M0 to M8 |
| [gamification_plan.md](gamification_plan.md) | Vision, goals, principles, feature overview, risks |
| [gamification_mechanics.md](gamification_mechanics.md) | XP, levels, streaks, crystals, energy, quests, leagues, achievements: the rules and numbers |
| [mascot_specification.md](mascot_specification.md) | Spascle, the SPASCLE mascot: look, poses, animation states, usage rules |
| [journey_page_ui_spec.md](journey_page_ui_spec.md) | The Journey page: layout, components, states, responsiveness, light/dark, motion |
| [supabase_auth_and_data.md](supabase_auth_and_data.md) | Supabase Auth flows, schema, RLS policies, server-authoritative XP, migrations |

Related:

- Agent instructions for this feature: `project_directory/.claude/agents/`
- Codebase map and customisation recipes: `project_documentation/PROJECT_STRUCTURE.md`
- Existing product docs: `project_documentation/*.md` (PRD, UI/UX specs, database design)

## Inspiration and originality

The *interaction patterns* are inspired by gamified learning products such as
Duolingo and Coddy: a vertical, winding lesson path, a three-column dashboard,
XP and streak counters, daily quests and weekly leagues. These are common genre
conventions.

SPASCLE must **not** copy their names, characters, artwork, colours, icons, copy
or sounds. Everything visual (mascot, node shapes, palette, league names,
wording) is SPASCLE's own and follows the existing design system in
`project_directory/styles/tokens.css`.
