import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { OAUTH_PROVIDERS, type OAuthProvider } from "@/lib/auth/oauth-providers";
import { getSupabaseConfig } from "@/lib/env";

const authSettingsSchema = z.object({ external: z.record(z.string(), z.boolean()) });

/**
 * Social providers that are switched on in Supabase, read from the public
 * `/auth/v1/settings` endpoint, so a button never leads to a "provider is not
 * enabled" error. Cached for a few minutes: turning a provider on or off in
 * the dashboard shows up without a redeploy.
 *
 * @returns Enabled providers in `OAUTH_PROVIDERS` order; empty when accounts
 * are off or the settings can't be read.
 */
export async function getEnabledOAuthProviders(): Promise<OAuthProvider[]> {
  "use cache";
  cacheLife("minutes");

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig) return [];

  try {
    const settingsResponse = await fetch(new URL("/auth/v1/settings", supabaseConfig.url), {
      headers: { apikey: supabaseConfig.publishableKey },
      signal: AbortSignal.timeout(3000),
    });
    if (!settingsResponse.ok) throw new Error(`HTTP ${settingsResponse.status}`);

    const authSettings = authSettingsSchema.parse(await settingsResponse.json());
    return OAUTH_PROVIDERS.filter((provider) => authSettings.external[provider] === true);
  } catch (settingsError) {
    console.error("[auth] Could not read enabled sign-in providers:", settingsError instanceof Error ? settingsError.message : "unknown");
    return [];
  }
}
