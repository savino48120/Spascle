import Script from "next/script";
import { SITE } from "@/lib/constants/site";

const GTAG_INIT_SCRIPT = `window['ga-disable-${SITE.googleAnalyticsId}'] = false;
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${SITE.googleAnalyticsId}', { anonymize_ip: true });`;

/**
 * Google Analytics 4 tag (gtag.js). Rendered only by `CookieConsent` once the
 * visitor accepts analytics cookies, and only in production builds, so local
 * development doesn't add visits. Client-side navigations are recorded by
 * GA4's enhanced measurement.
 */
export function GoogleAnalytics() {
  if (process.env.NODE_ENV !== "production") return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${SITE.googleAnalyticsId}`} strategy="afterInteractive" />
      <Script id="google-analytics-init" strategy="afterInteractive">
        {GTAG_INIT_SCRIPT}
      </Script>
    </>
  );
}

/** Stops a tag that already loaded this session from sending more data (after consent is withdrawn). */
export function disableGoogleAnalytics() {
  (window as unknown as Record<string, boolean>)[`ga-disable-${SITE.googleAnalyticsId}`] = true;
}
