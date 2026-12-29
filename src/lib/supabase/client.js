import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-side Supabase client.
 * Only uses NEXT_PUBLIC_* keys — safe for client components.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
