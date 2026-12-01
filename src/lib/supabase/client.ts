import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// NEXT_PUBLIC_ 開頭的變數必須用完整名稱寫出來，Next.js 才會在建置時帶進瀏覽器
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** 是否已經在 .env.local 設定好 Supabase */
export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/** 取得瀏覽器端的 Supabase 連線；尚未設定時回傳 null */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  client ??= createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return client;
}
