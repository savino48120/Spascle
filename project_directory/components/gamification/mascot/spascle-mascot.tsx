import { useId } from "react";
import { cn } from "@/lib/utils";

export type SpasclePose = "idle" | "wave" | "cheer";

interface SpascleMascotProps {
  pose?: SpasclePose;
  /** Rendered width in px; height follows the 5 : 6 artwork ratio. Omit to size with `className`. */
  size?: number;
  /** Accessible name. Without it the mascot is decorative and hidden from assistive tech. */
  title?: string;
  /** Idle float, blink and wave. Reduced-motion users never see them (global rule). */
  isAnimated?: boolean;
  className?: string;
}

/** Brand values, fixed in both themes so Spascle stays recognisable (mascot_specification.md §6). */
const MASCOT_COLOURS = {
  body: "#8e2a82",
  bodyHighlight: "#b047a4",
  coat: "#ffffff",
  coatShade: "#e7e3ee",
  hat: "#f5b301",
  hatShade: "#cf8f00",
  boot: "#3d2b36",
  sole: "#1f1419",
  steelToe: "#db9000",
  pen: "#0284c7",
  blush: "#f4a3c4",
  eyeInk: "#1b0f1a",
} as const;

/**
 * Spascle, SPASCLE's lab-coated engineer mascot (mascot_specification.md).
 * Pure SVG + CSS animation, so it renders on the server with no client JS.
 *
 * @example
 * <SpascleMascot pose="wave" size={140} title="Spascle waving hello" />
 */
export function SpascleMascot({ pose = "idle", size, title, isAnimated = true, className }: SpascleMascotProps) {
  const titleId = useId();
  const isWaving = pose === "wave";
  const isCheering = pose === "cheer";
  const isRightArmRaised = isWaving || isCheering;

  return (
    <svg
      viewBox="0 0 200 240"
      width={size}
      height={size ? Math.round(size * 1.2) : undefined}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-labelledby={title ? titleId : undefined}
      className={cn("mascot-glow overflow-visible", className)}
    >
      {title && <title id={titleId}>{title}</title>}

      <ellipse cx="100" cy="230" rx="52" ry="7" className="fill-foreground/15" />

      <g
        className={cn("stroke-mascot-outline", isAnimated && (isCheering ? "animate-bounce-soft" : "animate-float"))}
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* Safety boots with steel-toe stripe */}
        <path d="M60 196 h30 v18 h4 a6 6 0 0 1 0 12 H56 a10 10 0 0 1 -10 -10 a14 14 0 0 1 14 -14 z" fill={MASCOT_COLOURS.boot} />
        <path d="M110 196 h30 a14 14 0 0 1 14 14 a10 10 0 0 1 -10 10 H106 a6 6 0 0 1 0 -12 h4 z" fill={MASCOT_COLOURS.boot} />
        <path d="M48 220 H94" stroke={MASCOT_COLOURS.sole} strokeWidth="5" />
        <path d="M106 220 H152" stroke={MASCOT_COLOURS.sole} strokeWidth="5" />
        <path d="M52 206 q6 -6 14 -6" stroke={MASCOT_COLOURS.steelToe} strokeWidth="4" />
        <path d="M148 206 q-6 -6 -14 -6" stroke={MASCOT_COLOURS.steelToe} strokeWidth="4" />

        {/* Round particle body */}
        <ellipse cx="100" cy="136" rx="62" ry="66" fill={MASCOT_COLOURS.body} />
        <ellipse cx="80" cy="108" rx="20" ry="12" fill={MASCOT_COLOURS.bodyHighlight} stroke="none" opacity="0.55" />

        {/* Lab coat on the lower half: two panels open at the front, lapels and a pocket */}
        <path d="M58 150 Q42 170 46 188 Q52 204 80 205 L90 205 L88 170 L76 150 Z" fill={MASCOT_COLOURS.coat} />
        <path d="M142 150 Q158 170 154 188 Q148 204 120 205 L110 205 L112 170 L124 150 Z" fill={MASCOT_COLOURS.coat} />
        <path d="M76 150 L88 170 L80 166 L70 154 Z" fill={MASCOT_COLOURS.coatShade} />
        <path d="M124 150 L112 170 L120 166 L130 154 Z" fill={MASCOT_COLOURS.coatShade} />
        <rect x="56" y="178" width="18" height="14" rx="3" fill={MASCOT_COLOURS.coatShade} />
        <path d="M61 178 V169" stroke={MASCOT_COLOURS.pen} strokeWidth="4" />

        {/* Left arm (viewer's left): resting, or raised in the cheer pose */}
        {isCheering ? (
          <>
            <path d="M54 160 Q30 144 28 114" fill="none" className="stroke-mascot-outline" strokeWidth="20" />
            <path d="M54 160 Q30 144 28 114" fill="none" stroke={MASCOT_COLOURS.coat} strokeWidth="14" />
            <circle cx="28" cy="108" r="8" fill={MASCOT_COLOURS.body} />
          </>
        ) : (
          <>
            <path d="M54 160 Q36 176 40 194" fill="none" className="stroke-mascot-outline" strokeWidth="20" />
            <path d="M54 160 Q36 176 40 194" fill="none" stroke={MASCOT_COLOURS.coat} strokeWidth="14" />
            <circle cx="40" cy="198" r="8" fill={MASCOT_COLOURS.body} />
          </>
        )}

        {/* Right arm: raised in the wave and cheer poses, waving only in the wave pose */}
        <g
          className={cn(isWaving && isAnimated && "animate-wave")}
          style={{ transformOrigin: "146px 160px" }}
        >
          {isRightArmRaised ? (
            <>
              <path d="M146 160 Q170 144 172 114" fill="none" className="stroke-mascot-outline" strokeWidth="20" />
              <path d="M146 160 Q170 144 172 114" fill="none" stroke={MASCOT_COLOURS.coat} strokeWidth="14" />
              <circle cx="172" cy="108" r="8" fill={MASCOT_COLOURS.body} />
            </>
          ) : (
            <>
              <path d="M146 160 Q164 176 160 194" fill="none" className="stroke-mascot-outline" strokeWidth="20" />
              <path d="M146 160 Q164 176 160 194" fill="none" stroke={MASCOT_COLOURS.coat} strokeWidth="14" />
              <circle cx="160" cy="198" r="8" fill={MASCOT_COLOURS.body} />
            </>
          )}
        </g>

        {/* Face: happy closed eyes and an open smile when cheering */}
        {isCheering ? (
          <>
            <path d="M68 116 Q80 102 92 116" fill="none" strokeWidth="5" />
            <path d="M108 116 Q120 102 132 116" fill="none" strokeWidth="5" />
          </>
        ) : (
          <g className={cn(isAnimated && "animate-blink")} style={{ transformOrigin: "100px 112px" }}>
            <ellipse cx="80" cy="112" rx="13" ry="15" fill="#ffffff" />
            <ellipse cx="120" cy="112" rx="13" ry="15" fill="#ffffff" />
            <circle cx="83" cy="115" r="7" fill={MASCOT_COLOURS.eyeInk} stroke="none" />
            <circle cx="123" cy="115" r="7" fill={MASCOT_COLOURS.eyeInk} stroke="none" />
            <circle cx="86" cy="111" r="2.5" fill="#ffffff" stroke="none" />
            <circle cx="126" cy="111" r="2.5" fill="#ffffff" stroke="none" />
          </g>
        )}
        <ellipse cx="66" cy="134" rx="7" ry="4" fill={MASCOT_COLOURS.blush} stroke="none" />
        <ellipse cx="134" cy="134" rx="7" ry="4" fill={MASCOT_COLOURS.blush} stroke="none" />
        {isCheering ? (
          <path d="M84 132 Q100 158 116 132 Z" fill={MASCOT_COLOURS.eyeInk} />
        ) : (
          <path d="M90 136 Q100 146 110 136" fill="none" />
        )}

        {/* Engineer's hard hat */}
        <path d="M46 88 Q46 40 100 38 Q154 40 154 88 Z" fill={MASCOT_COLOURS.hat} />
        <path d="M92 40 Q100 36 108 40 L108 86 L92 86 Z" fill={MASCOT_COLOURS.hatShade} />
        <path d="M60 80 Q62 56 80 48" fill="none" stroke="#ffe08a" strokeWidth="4" opacity="0.8" />
        <rect x="34" y="84" width="132" height="12" rx="6" fill={MASCOT_COLOURS.hat} />
      </g>
    </svg>
  );
}
