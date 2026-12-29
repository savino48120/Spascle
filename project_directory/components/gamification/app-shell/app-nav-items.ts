import { BookOpen, Dumbbell, Route, Target, Trophy, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ROUTES } from "@/lib/constants/routes";

export type AppNavKey = "journey" | "practice" | "quests" | "leagues" | "profile" | "course";

export interface AppNavItem {
  key: AppNavKey;
  label: string;
  Icon: LucideIcon;
  /** `null` while the screen is not built yet; the item shows as "Soon". */
  href: string | null;
  /** Shown in the mobile bottom tab bar (max five). */
  isInTabBar: boolean;
}

/** Gamified app navigation (journey_page_ui_spec.md §2). */
export const APP_NAV_ITEMS: readonly AppNavItem[] = [
  { key: "journey", label: "Journey", Icon: Route, href: ROUTES.journey, isInTabBar: true },
  { key: "practice", label: "Practice", Icon: Dumbbell, href: null, isInTabBar: true },
  { key: "quests", label: "Quests", Icon: Target, href: ROUTES.quests, isInTabBar: true },
  { key: "leagues", label: "Leagues", Icon: Trophy, href: ROUTES.leagues, isInTabBar: true },
  { key: "profile", label: "Profile", Icon: UserRound, href: ROUTES.profile, isInTabBar: true },
  { key: "course", label: "Course outline", Icon: BookOpen, href: ROUTES.python, isInTabBar: false },
];
