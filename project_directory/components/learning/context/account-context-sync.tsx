"use client";

import { useEffect } from "react";
import { useGlobalContext } from "@/hooks/use-learning-preferences";
import { saveScientificContext } from "@/services/profile/actions";
import type { ScientificContextSlug } from "@/types/content";

const MOVED_KEY_PREFIX = "spascle-context-moved:";

/**
 * Keeps this device's default scientific field in step with the account
 * (M6). The first time a learner signs in on a device, a field they chose
 * as a guest moves to their account; after that the account's field wins.
 * Renders nothing.
 */
export function AccountContextSync({ userId, accountContext }: { userId: string; accountContext: ScientificContextSlug }) {
  useEffect(() => {
    const movedKey = `${MOVED_KEY_PREFIX}${userId}`;
    let hasMovedBefore = true;
    try {
      hasMovedBefore = localStorage.getItem(movedKey) !== null;
      if (!hasMovedBefore) localStorage.setItem(movedKey, "1");
    } catch {
      // Storage unavailable: treat the account as the source of truth.
    }

    const deviceContext = useGlobalContext.readStored();
    if (!hasMovedBefore && deviceContext && deviceContext !== accountContext) {
      void saveScientificContext(deviceContext);
      return;
    }
    if (deviceContext !== accountContext) useGlobalContext.write(accountContext);
  }, [userId, accountContext]);

  return null;
}
