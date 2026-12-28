"use client";

import { Cookie } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { OPEN_COOKIE_SETTINGS_EVENT, useAnalyticsConsent } from "@/hooks/use-analytics-consent";
import { ROUTES } from "@/lib/constants/routes";
import { disableGoogleAnalytics, GoogleAnalytics } from "./google-analytics";

const subscribeToNothing = () => () => {};

/**
 * Asks once per device whether analytics cookies may be used, and loads
 * Google Analytics only after "Accept". Sign-in cookies and saved settings
 * are strictly necessary and don't need consent. "Cookie settings" (footer,
 * privacy policy) reopens the banner to change the choice.
 */
export function CookieConsent() {
  const [analyticsConsent, setAnalyticsConsent] = useAnalyticsConsent();
  const [isReopened, setIsReopened] = useState(false);
  // The choice lives in localStorage, so the banner is decided after hydration (no flash for returning visitors).
  const isClient = useSyncExternalStore(subscribeToNothing, () => true, () => false);

  useEffect(() => {
    const reopenBanner = () => setIsReopened(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, reopenBanner);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, reopenBanner);
  }, []);

  function chooseAnalytics(isAccepted: boolean) {
    if (!isAccepted) disableGoogleAnalytics();
    setAnalyticsConsent(isAccepted ? "granted" : "denied");
    setIsReopened(false);
  }

  const isBannerVisible = isClient && (analyticsConsent === "unanswered" || isReopened);

  return (
    <>
      {analyticsConsent === "granted" && <GoogleAnalytics />}
      {isBannerVisible && (
        <section
          aria-label="Cookie choices"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-2xl sm:inset-x-6 sm:bottom-6 sm:flex-row sm:items-center sm:p-5"
        >
          <div className="flex flex-1 gap-3">
            <Cookie aria-hidden className="mt-0.5 size-5 shrink-0 text-secondary" />
            <p className="text-body-sm text-foreground-secondary">
              We use essential cookies to keep you signed in. With your permission, we&apos;d also use Google Analytics to see
              which lessons help most. No ads, ever.{" "}
              <Link href={`${ROUTES.privacy}#cookies`} className="font-semibold text-primary-emphasis underline underline-offset-2">
                Learn more
              </Link>
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="secondary" size="sm" className="flex-1 sm:flex-none" onClick={() => chooseAnalytics(false)}>
              Decline
            </Button>
            <Button size="sm" className="flex-1 sm:flex-none" onClick={() => chooseAnalytics(true)}>
              Accept analytics
            </Button>
          </div>
        </section>
      )}
    </>
  );
}

/** Opens the cookie banner so the visitor can change their analytics choice. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))}>
      Cookie settings
    </button>
  );
}
