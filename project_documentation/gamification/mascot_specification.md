# Mascot Specification: Spascle

Status: Prototype artwork (inline SVG). A designer may replace the artwork
later but should keep the traits and component API below.
Last updated: 13 December 2026

## 1. Concept

**Spascle** is SPASCLE's guide: a small, round, cheerful
scientist-engineer. They stand for curiosity plus safe, careful practice:
the scientist who also builds things.

Spascle is an original character. It must not resemble any other product's
mascot (no birds or owls, no green body, no similar silhouette).

## 2. Visual traits (required)

| Trait | Description |
|---|---|
| Body | Round, slightly pear-shaped "particle" body in SPASCLE plum (`--tk-primary` family) |
| Face | Large friendly eyes with highlights, small smile, light blush |
| Lab coat | White coat with lapels, a chest pocket holding a pen, open at the front |
| Engineer's cap | Safety-yellow hard hat (secondary gold family) with a brim and centre ridge |
| Safety boots | Chunky dark boots with a gold steel-toe stripe and thick soles |
| Accessory | Optional: holds a small flask or a wrench, depending on pose |

Silhouette must read clearly at 48px (hat + round body + boots).

## 3. Poses

| Pose | Use |
|---|---|
| `idle` | Default on the Journey, beside the current node |
| `wave` | Greeting on first visit or sign-in |
| `cheer` | Lesson complete, level up, streak milestone |
| `think` | Empty states, hints, "not available yet" |

Phase 1 ships `idle` and `wave`. `cheer` and `think` come with Phase 3 celebrations.

## 4. Animation states

All animations are CSS keyframes defined in `app/globals.css` and are disabled
by the global `prefers-reduced-motion` rule.

| Animation | Element | Timing |
|---|---|---|
| `float` | Whole character bobs up and down | 3.2s ease-in-out infinite |
| `blink` | Eyes scale to a line | every ~5s |
| `wave` | Raised arm rotates around the shoulder | 1.6s ease-in-out infinite (wave pose) |
| `hat-tip` | Hat tilts briefly | on hover |
| `pop-in` | Scale from 0.6 with overshoot | on mount, 500ms |

## 5. Component API

```tsx
<SpascleMascot pose="idle" size={140} title="Spascle, your lab guide" />
```

- `pose`: `"idle" | "wave"` (extend as poses are added)
- `size`: rendered width in px (height keeps the 1 : 1.2 aspect ratio)
- `title`: if given, the SVG is announced with this accessible name; otherwise
  it is decorative (`aria-hidden`)
- `isAnimated`: defaults to `true`

## 6. Theme behaviour

- Body colours use fixed brand values so Spascle is recognisable in both themes.
- Outlines use a dark stroke in light mode; in dark mode a soft glow / light
  outline keeps the silhouette visible on `#111827`.
- The lab coat stays white in both themes.

## 7. Voice

Short, warm, encouraging, lightly nerdy. Examples:
- "Ready for today's experiment?"
- "Nice run! Your code compiled your confidence."
- Never sarcastic about mistakes; never guilt-trips about streaks.
