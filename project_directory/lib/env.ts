import { z } from "zod";

const supabaseConfigSchema = z.object({
  url: z.url(),
  publishableKey: z.string().min(20),
});

export type SupabaseConfig = z.infer<typeof supabaseConfigSchema>;

/**
 * Reads and validates the public Supabase settings.
 *
 * Accounts are optional until they launch: when neither variable is set (for
 * example a preview deployment without Supabase), this returns `null` and the
 * app runs in guest mode. A partial or malformed configuration is a deployment
 * mistake, so it throws instead of silently disabling sign-in.
 *
 * `process.env.NEXT_PUBLIC_*` must be referenced literally so Next.js can
 * inline the values into client bundles.
 *
 * @returns The validated config, or `null` when Supabase is not configured.
 * @throws Error when only one variable is set or a value is invalid.
 */
export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url && !publishableKey) return null;

  const parsedConfig = supabaseConfigSchema.safeParse({ url, publishableKey });
  if (!parsedConfig.success) {
    throw new Error(
      "Invalid Supabase configuration: set both NEXT_PUBLIC_SUPABASE_URL (a URL) and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or neither.",
    );
  }
  return parsedConfig.data;
}
