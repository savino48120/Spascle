import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Text input (ui_specification §9), styled to match `SelectTrigger`. Set `aria-invalid` to show the error state. */
function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-md border border-input bg-surface px-3 text-body text-foreground shadow-xs",
        "transition-colors placeholder:text-foreground-muted hover:border-primary",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-foreground",
        "aria-invalid:border-error-border aria-invalid:focus-visible:outline-error",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
