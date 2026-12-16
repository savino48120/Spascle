import { Check, Flame, Gem, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { cn } from "@/lib/utils";

/** Atom positions for the decorative crystal lattice, in SVG units (5 × 4 grid). */
const LATTICE_ATOMS = Array.from({ length: 4 }, (_, row) =>
  Array.from({ length: 5 }, (_, column) => ({ id: `${row}-${column}`, row, column, cx: 40 + column * 80, cy: 40 + row * 80 })),
).flat();

const LATTICE_BONDS = LATTICE_ATOMS.flatMap((atom) => [
  ...(atom.column < 4 ? [{ id: `${atom.id}-h`, x1: atom.cx, y1: atom.cy, x2: atom.cx + 80, y2: atom.cy }] : []),
  ...(atom.row < 3 ? [{ id: `${atom.id}-v`, x1: atom.cx, y1: atom.cy, x2: atom.cx, y2: atom.cy + 80 }] : []),
]);

/** Atoms drawn larger and in gold, like dopant atoms in a crystal. */
const HIGHLIGHTED_ATOM_IDS = new Set(["1-1", "2-3", "0-4"]);

/**
 * A crystal lattice with an orbiting electron: a nod to SPASCLE's materials
 * science roots. Purely decorative.
 */
function CrystalLattice({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 320" fill="none" className={cn("pointer-events-none select-none", className)}>
      <g className="stroke-on-primary/25" strokeWidth="2">
        {LATTICE_BONDS.map(({ id, ...bondLine }) => (
          <line key={id} {...bondLine} />
        ))}
      </g>
      {LATTICE_ATOMS.map(({ id, cx, cy }) => {
        const isHighlighted = HIGHLIGHTED_ATOM_IDS.has(id);
        return (
          <circle
            key={id}
            cx={cx}
            cy={cy}
            r={isHighlighted ? 11 : 7}
            className={isHighlighted ? "fill-secondary" : "fill-on-primary/40"}
          />
        );
      })}
      <g className="origin-center animate-spin-slow [transform-box:fill-box]">
        <ellipse cx="120" cy="120" rx="58" ry="22" className="stroke-on-primary/45" strokeWidth="1.5" strokeDasharray="4 6" />
        <circle cx="178" cy="120" r="5" className="fill-secondary" />
      </g>
    </svg>
  );
}

interface FloatingChipProps {
  Icon: LucideIcon;
  label: string;
  iconClassName: string;
  className?: string;
}

function FloatingChip({ Icon, label, iconClassName, className }: FloatingChipProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "absolute flex animate-float items-center gap-2 rounded-full border border-on-primary/20 bg-on-primary/10 px-3 py-1.5",
        "text-body-sm font-bold text-on-primary shadow-lg backdrop-blur-sm",
        className,
      )}
    >
      <Icon className={cn("size-4", iconClassName)} />
      {label}
    </div>
  );
}

/** A tiny code window showing the kind of program learners write. */
function CodeSnippetCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "absolute w-64 animate-float rounded-xl border border-code-border bg-code-surface p-4 font-mono text-caption whitespace-nowrap text-code-foreground shadow-lg",
        className,
      )}
    >
      <div className="mb-3 flex gap-1.5">
        <span className="size-2.5 rounded-full bg-error" />
        <span className="size-2.5 rounded-full bg-warning" />
        <span className="size-2.5 rounded-full bg-success" />
      </div>
      <p>
        density = mass / volume
      </p>
      <p>
        <span className="text-code-function">print</span>(<span className="text-code-string">f&quot;{"{density:.2f}"} g/cm³&quot;</span>)
      </p>
      <p className="mt-3 flex items-center gap-1.5 border-t border-code-border pt-2 text-success">
        <Check className="size-3.5" strokeWidth={3} />
        2.70 g/cm³
      </p>
    </div>
  );
}

const SELLING_POINTS = [
  "Lessons written for your scientific field",
  "Run real Python right in your browser",
  "Earn XP, keep a streak and climb leagues",
] as const;

/**
 * Full-page background for the auth pages: crystal lattices drifting on the
 * plum gradient. Shown on every screen size; place it first inside a
 * `relative isolate` container.
 */
export function AuthBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <CrystalLattice className="absolute -top-16 -left-24 w-[36rem] opacity-25 lg:opacity-20" />
      <CrystalLattice className="absolute top-1/3 -right-40 w-[40rem] -rotate-6 opacity-30" />
      <CrystalLattice className="absolute -bottom-48 left-1/4 w-[30rem] rotate-12 opacity-15" />
    </div>
  );
}

/**
 * The main illustration, left of the form on large screens: Spascle, a code
 * card, floating stat chips, the headline and selling points. Hidden on
 * small screens, where only `AuthBackdrop` shows. Every animation stops under
 * `prefers-reduced-motion` (globals.css).
 */
export function AuthIllustration({ className }: { className?: string }) {
  return (
    <section aria-labelledby="auth-illustration-heading" className={cn("flex-col gap-10", className)}>
      <div className="relative h-80 w-full max-w-lg">
        <div className="absolute top-6 left-4 w-44 animate-float [animation-delay:-1s] xl:w-52">
          <SpascleMascot pose="wave" title="Spascle, the SPASCLE lab guide, waving" className="mascot-glow w-full" />
        </div>
        <CodeSnippetCard className="right-4 bottom-8 [animation-delay:-2s]" />
        <FloatingChip Icon={Zap} label="+15 XP" iconClassName="fill-xp text-xp" className="top-2 right-28 [animation-delay:-0.5s]" />
        <FloatingChip Icon={Flame} label="7-day streak" iconClassName="fill-streak text-streak" className="bottom-0 left-0 [animation-delay:-1.8s]" />
      </div>

      <div className="flex max-w-lg flex-col gap-5">
        <h2 id="auth-illustration-heading" className="text-h1 text-balance text-on-primary">
          Learn Python for science, one small step at a time.
        </h2>
        <ul className="flex flex-col gap-3">
          {SELLING_POINTS.map((sellingPoint) => (
            <li key={sellingPoint} className="flex items-center gap-3 text-body-lg text-on-primary/90">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-on-secondary">
                <Check aria-hidden className="size-3.5" strokeWidth={3} />
              </span>
              {sellingPoint}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Elements that sit around and behind the glass form card, peeking out from
 * its edges. Render inside the form's `relative` wrapper, before the card.
 */
export function AuthFormDecorations({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      <div className="absolute -top-10 -right-6 size-28 animate-float rounded-full bg-secondary/80 [animation-delay:-0.8s]" />
      <svg viewBox="0 0 120 120" fill="none" className="absolute -top-14 -right-12 size-36 origin-center animate-spin-slow">
        <ellipse cx="60" cy="60" rx="56" ry="22" className="stroke-on-primary/50" strokeWidth="1.5" strokeDasharray="4 6" />
        <circle cx="116" cy="60" r="4" className="fill-on-primary" />
      </svg>
      <div className="absolute -bottom-10 -left-10 size-24 animate-float rounded-full bg-node-current/70 [animation-delay:-2.2s]" />
      <div className="absolute -right-7 bottom-24 grid size-14 animate-float place-items-center rounded-2xl border border-on-primary/25 bg-on-primary/15 shadow-lg backdrop-blur-sm [animation-delay:-2.6s]">
        <Gem className="size-7 fill-crystal/30 text-crystal" />
      </div>
    </div>
  );
}
