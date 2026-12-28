import { AuthBackdrop, AuthFormDecorations, AuthIllustration } from "@/components/auth/auth-showcase";
import { GuestHeaderLink } from "@/components/auth/guest-header-link";
import { SiteLogo } from "@/components/layout/site-logo";
import { SkipLink } from "@/components/layout/skip-link";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/**
 * Shell for sign-in, sign-up and password pages. A plum background with
 * crystal lattices spans the whole page; on large screens the illustration
 * sits on the left and a few elements float behind the glass form card on
 * the right. Small screens show only the background and the form.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative isolate flex min-h-dvh flex-1 flex-col overflow-hidden bg-linear-to-br from-primary to-node-current-shadow">
      <SkipLink />
      <AuthBackdrop />

      <header className="flex h-header items-center justify-between px-4 sm:px-6 lg:px-10">
        <SiteLogo className="text-on-primary" markClassName="bg-on-primary text-primary" wordmarkClassName="hidden min-[400px]:inline" />
        <div className="flex items-center gap-1 sm:gap-2">
          <GuestHeaderLink />
          <ThemeToggle className="text-on-primary hover:bg-on-primary/15 hover:text-on-primary" />
        </div>
      </header>

      <div className="mx-auto grid w-full flex-1 items-center justify-center gap-12 px-4 pt-4 pb-12 sm:px-6 lg:grid-cols-[minmax(0,32rem)_minmax(0,28rem)] lg:px-10 lg:pb-16 xl:gap-16">
        <AuthIllustration className="hidden lg:flex" />

        <main id="main-content" className="relative mx-auto flex w-full max-w-md justify-center">
          <AuthFormDecorations className="hidden lg:block" />
          {children}
        </main>
      </div>
    </div>
  );
}
