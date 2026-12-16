import { Suspense } from "react";
import { UserMenu, UserMenuFallback } from "@/components/auth/user-menu";
import { AppSidebarNav } from "@/components/gamification/app-shell/app-sidebar-nav";
import { MobileTabBar } from "@/components/gamification/app-shell/mobile-tab-bar";
import { SkipLink } from "@/components/layout/skip-link";

/**
 * Gamified app shell (journey_page_ui_spec.md §2): navigation column on
 * desktop, bottom tab bar below `lg`. Pages render their own `<main>`.
 */
export default function GamifiedAppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SkipLink />
      <div className="flex flex-1">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 overflow-y-auto border-r-2 border-border bg-surface lg:block">
          <AppSidebarNav
            accountMenu={
              <Suspense fallback={<UserMenuFallback />}>
                <UserMenu />
              </Suspense>
            }
          />
        </aside>
        <div className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</div>
      </div>
      <MobileTabBar />
    </>
  );
}
