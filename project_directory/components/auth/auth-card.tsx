import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  /** Links under the card, such as "Already have an account?". Sits on the plum background. */
  footer?: ReactNode;
}

/**
 * Frosted-glass card used by every auth page. The surface stays mostly
 * opaque so text contrast doesn't depend on what floats behind it.
 */
export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <div className="relative z-10 flex w-full flex-col gap-6">
      <div className="flex flex-col gap-6 rounded-2xl border border-on-primary/30 bg-surface/80 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-h2 text-foreground">{title}</h1>
          <p className="text-body text-foreground-secondary">{description}</p>
        </header>
        {children}
      </div>
      {footer && <div className="text-center text-body-sm text-on-primary/90">{footer}</div>}
    </div>
  );
}
