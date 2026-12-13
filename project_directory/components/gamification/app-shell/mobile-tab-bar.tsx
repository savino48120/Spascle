"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { APP_NAV_ITEMS } from "./app-nav-items";

/** Fixed bottom tab bar for screens below `lg` (journey_page_ui_spec.md §2). */
export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl items-stretch justify-around">
        {APP_NAV_ITEMS.filter((navItem) => navItem.isInTabBar).map(({ key, label, Icon, href }) => {
          const isActive = href !== null && pathname === href;
          const itemClasses = "flex min-w-14 flex-col items-center gap-0.5 px-2 py-2 text-caption font-semibold";

          return (
            <li key={key} className="flex">
              {href ? (
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(itemClasses, isActive ? "text-primary-emphasis" : "text-foreground-secondary hover:text-foreground")}
                >
                  <Icon
                    aria-hidden
                    className={cn("size-6 rounded-lg", isActive && "bg-primary-subtle outline-4 outline-primary-subtle")}
                  />
                  {label}
                </Link>
              ) : (
                <span aria-disabled className={cn(itemClasses, "cursor-not-allowed text-disabled-foreground")}>
                  <Icon aria-hidden className="size-6" />
                  {label}
                  <span className="sr-only"> (coming soon)</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
