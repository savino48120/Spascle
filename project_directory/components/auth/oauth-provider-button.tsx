"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { OAUTH_PROVIDER_LABELS, type OAuthProvider } from "@/lib/auth/oauth-providers";
import { PROVIDER_ICONS } from "./provider-icons";

/** One "Continue with …" button. While any provider is starting, all are disabled and the chosen one shows a spinner. */
export function OAuthProviderButton({ provider }: { provider: OAuthProvider }) {
  const { pending: isPending, data: pendingFormData } = useFormStatus();
  const isThisProviderPending = isPending && pendingFormData?.get("provider") === provider;
  const ProviderIcon = PROVIDER_ICONS[provider];

  return (
    <Button
      type="submit"
      name="provider"
      value={provider}
      variant="secondary"
      className="w-full"
      isLoading={isThisProviderPending}
      disabled={isPending && !isThisProviderPending}
    >
      {!isThisProviderPending && <ProviderIcon className="size-5" />}
      Continue with {OAUTH_PROVIDER_LABELS[provider]}
    </Button>
  );
}
