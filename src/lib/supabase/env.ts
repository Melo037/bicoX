export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    "";

  const isConfigured =
    url.startsWith("https://") &&
    !url.includes("seu-projeto") &&
    anonKey.length > 20 &&
    !anonKey.includes("COLE_SUA_CHAVE") &&
    !anonKey.includes("sua-chave");

  return { url, anonKey, isConfigured };
}
