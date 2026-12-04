import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/supabase/database.types";
import { getSupabaseConfig } from "./env";

export function createClient() {
  const { url, anonKey } = getSupabaseConfig();

  return createBrowserClient<Database>(url, anonKey);
}
