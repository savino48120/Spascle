"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SiteLogo } from "@/components/layout/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/utils";
import { APP_NAV_ITEMS } from "./app-nav-items";

const NAV_ITEM_CLASSES =
  "flex items-center gap-3 rounded-xl border-2 border-transparent px-3 py-2.5 text-body-sm font-bold tracking-wide uppercase";

/**
 * Desktop app navigation column (≥ lg). Items without a page yet are shown as "Soon".
 *
 * @param accountMenu - Server-rendered account menu (`UserMenu`), shown at the bottom.
 */
export function AppSidebarNav({ accountMenu }: { accountMenu?: ReactNode }) {
  const pathname = usePathname();

  return (
    <nav aria-label="App" className="flex h-full flex-col gap-6 px-4 py-6">
      <SiteLogo className="px-3" />
      <ul className="flex flex-col gap-1">
        {APP_NAV_ITEMS.map(({ key, label, Icon, href }) => {
          const isActive = href !== null && pathname === href;
          const content = (
            <>
              <Icon aria-hidden className={cn("size-6 shrink-0", isActive ? "text-primary-emphasis" : "text-foreground-muted")} />
              <span className="min-w-0 flex-1 truncate">{label}</span>
            </>
          );

          return (
            <li key={key}>
              {href ? (
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    NAV_ITEM_CLASSES,
                    "transition-colors",
                    isActive
                      ? "border-primary-subtle-border bg-primary-subtle text-primary-emphasis"
                      : "text-foreground-secondary hover:bg-surface-secondary hover:text-foreground",
                  )}
                >
                  {content}
                </Link>
              ) : (
                <span aria-disabled className={cn(NAV_ITEM_CLASSES, "cursor-not-allowed text-foreground-muted")}>
                  {content}
                  <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-caption font-semibold tracking-normal normal-case">
                    Soon
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-auto flex flex-col gap-3">
        <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2">
          <span className="text-label text-foreground-secondary">Theme</span>
          <ThemeToggle />
        </div>
        {accountMenu && <div className="flex justify-end px-1">{accountMenu}</div>}
      </div>
    </nav>
  );
}
