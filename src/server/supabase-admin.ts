import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

const DATABASE_TIMEOUT_MS = 10_000;

let client: SupabaseClient | undefined;

/**
 * The only way to the database. The secret key skips row level security, so this client must
 * never reach the browser, and every caller decides for itself what a viewer may see.
 */
export function supabaseAdmin(): SupabaseClient {
  if (client) return client;
  const env = supabaseEnv();
  client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    db: { timeout: DATABASE_TIMEOUT_MS },
  });
  return client;
}
