import { SiteLogo } from "@/components/layout/site-logo";
import { SkipLink } from "@/components/layout/skip-link";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/** Minimal shell for sign-in, sign-up and password pages: logo, theme toggle, centred card. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SkipLink />
      <header className="flex h-header items-center justify-between border-b border-border bg-surface px-4 lg:px-6">
        <SiteLogo />
        <ThemeToggle />
      </header>
      <main id="main-content" className="flex flex-1 items-start justify-center bg-background px-4 py-10 sm:py-16">
        {children}
      </main>
    </>
  );
}
