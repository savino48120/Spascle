import { z } from "zod";

/**
 * Social sign-in providers SPASCLE offers, in button order. Each must also be
 * enabled in Supabase (dashboard → Authentication → Sign In / Providers, or
 * `auth.external` in supabase/config.jsonc locally); buttons only show for
 * providers Supabase reports as enabled.
 *
 * Apple is left out on purpose: Sign in with Apple needs a paid Apple
 * Developer Program membership.
 */
export const OAUTH_PROVIDERS = ["google", "github"] as const;

export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

export const OAUTH_PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: "Google",
  github: "GitHub",
};

export const oauthProviderSchema = z.enum(OAUTH_PROVIDERS);
