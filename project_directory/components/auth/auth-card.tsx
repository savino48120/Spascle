import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  /** Links under the card, such as "Already have an account?". */
  footer?: ReactNode;
}

/** Centred card used by every auth page. */
export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col gap-6 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-h2 text-foreground">{title}</h1>
          <p className="text-body text-foreground-secondary">{description}</p>
        </header>
        {children}
      </div>
      {footer && <div className="text-center text-body-sm text-foreground-secondary">{footer}</div>}
    </div>
  );
}
