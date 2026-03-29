import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export type DbClient = ReturnType<typeof createSupabaseClient>;

/**
 * Create a Supabase client for use in the browser or with user auth.
 */
export function createClient(accessToken?: string): DbClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_ANON_KEY");
  }

  return createSupabaseClient(url, anonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: typeof window !== "undefined",
    },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}

/**
 * Create a Supabase service-role client for server-side operations.
 * Bypasses RLS — only use in trusted server contexts.
 */
export function getServiceClient(): DbClient {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;

  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY");
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
