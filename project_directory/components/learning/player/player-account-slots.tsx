import { Suspense } from "react";
import { UserMenu, UserMenuFallback } from "@/components/auth/user-menu";
import { CelebrationAccountPrompt } from "./celebration-account-prompt";

/**
 * Request-time pieces of the lesson player, rendered outside its cached
 * content and passed in as slots: the account menu for the top bar and the
 * guest sign-up prompt for the celebration.
 */
export const playerAccountSlots = {
  accountMenu: (
    <Suspense fallback={<UserMenuFallback />}>
      <UserMenu />
    </Suspense>
  ),
  accountPrompt: (
    <Suspense fallback={null}>
      <CelebrationAccountPrompt />
    </Suspense>
  ),
};
