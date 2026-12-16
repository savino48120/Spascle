import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/env";

/**
 * Refreshes the Supabase session cookie on every request (called from
 * `proxy.ts`). Authorization is not decided here: pages and Server Actions
 * verify the user themselves.
 *
 * @param request - The incoming request.
 * @returns A response that forwards the request with refreshed auth cookies.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig) return response;

  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        // Cache-control headers that stop CDNs caching a response carrying auth cookies.
        for (const [headerName, headerValue] of Object.entries(headers)) response.headers.set(headerName, headerValue);
      },
    },
  });

  // Must run between creating the client and returning, or sessions can drop at random.
  await supabase.auth.getClaims();
  return response;
}
