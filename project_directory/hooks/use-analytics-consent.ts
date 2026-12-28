"use client";

import { createLocalPreference } from "@/lib/local-preference";

export type AnalyticsConsent = "unanswered" | "granted" | "denied";

/**
 * The visitor's choice about analytics cookies on this device. Analytics
 * stays off until it is `granted` (UK/EU consent rules; safest everywhere).
 */
export const useAnalyticsConsent = createLocalPreference<AnalyticsConsent>(
  "spascle-analytics-consent",
  ["unanswered", "granted", "denied"],
  "unanswered",
);

/** Event that reopens the cookie banner, e.g. from "Cookie settings" in the footer. */
export const OPEN_COOKIE_SETTINGS_EVENT = "spascle:open-cookie-settings";
