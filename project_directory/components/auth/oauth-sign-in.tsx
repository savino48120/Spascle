import { signInWithOAuth } from "@/services/auth/actions";
import { getEnabledOAuthProviders } from "@/services/auth/get-enabled-oauth-providers";
import { OAuthProviderButton } from "./oauth-provider-button";

/**
 * "Continue with Google / GitHub" buttons and an "or use your email" divider.
 * Renders nothing when no provider is enabled in Supabase. Signing in this
 * way also creates the account on first use, so it serves sign-up too.
 *
 * @param nextPath - Where to go after signing in; re-checked on the server.
 */
export async function OAuthSignIn({ nextPath }: { nextPath?: string }) {
  const enabledProviders = await getEnabledOAuthProviders();
  if (enabledProviders.length === 0) return null;

  return (
    <div className="flex flex-col gap-5">
      <form action={signInWithOAuth} className="flex flex-col gap-3">
        {nextPath && <input type="hidden" name="next" value={nextPath} />}
        {enabledProviders.map((provider) => (
          <OAuthProviderButton key={provider} provider={provider} />
        ))}
      </form>
      <div className="flex items-center gap-3 text-body-sm text-foreground-secondary">
        <span className="h-px flex-1 bg-divider" />
        or use your email
        <span className="h-px flex-1 bg-divider" />
      </div>
    </div>
  );
}
