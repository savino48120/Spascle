import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const progressFillVariants = cva("relative h-full overflow-hidden rounded-full transition-[width] duration-700 ease-out", {
  variants: {
    tone: {
      xp: "bg-xp",
      primary: "bg-primary",
      success: "bg-success",
    },
  },
  defaultVariants: { tone: "xp" },
});

interface ProgressBarProps extends VariantProps<typeof progressFillVariants> {
  value: number;
  max: number;
  /** Accessible name, e.g. "Level 3 progress". */
  label: string;
  /** Optional text shown inside the bar, e.g. "20 / 30". */
  valueText?: string;
  className?: string;
}

/** Rounded gamification progress bar with a moving shine on the filled part. */
export function ProgressBar({ value, max, label, valueText, tone, className }: ProgressBarProps) {
  const clampedValue = Math.min(Math.max(value, 0), max);
  const fillPercent = max > 0 ? (clampedValue / max) * 100 : 0;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clampedValue}
      aria-valuetext={valueText}
      className={cn("relative h-4 w-full overflow-hidden rounded-full bg-surface-secondary", className)}
    >
      <div className={progressFillVariants({ tone })} style={{ width: `${fillPercent}%` }}>
        <span aria-hidden className="absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-white/35 blur-sm" />
      </div>
      {valueText && (
        <span aria-hidden className="absolute inset-0 grid place-items-center text-caption font-semibold text-foreground">
          {valueText}
        </span>
      )}
    </div>
  );
}
