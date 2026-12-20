// 只在伺服器端（app/api）使用：用 Secret key 操作資料庫與帳號。
// 這個檔案絕對不能被瀏覽器端的程式 import。
import { createHmac, randomInt } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let admin: SupabaseClient | null = null;

/** 伺服器端的管理用連線；沒設定金鑰時回傳 null */
export function getAdmin(): SupabaseClient | null {
  if (!url || !secretKey) return null;
  admin ??= createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
}

/** 用 Secret key 當鹽做雜湊：臨時密碼與 IP 都只存雜湊 */
export function hmac(value: string): string {
  return createHmac("sha256", secretKey ?? "").update(value).digest("hex");
}

/** 6 位數（100000～999999） */
export function sixDigits(): string {
  return String(randomInt(100000, 1000000));
}

/** 從請求取得來源 IP 的雜湊（Vercel 會放在 x-forwarded-for 第一個） */
export function ipHash(request: Request): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return hmac(`ip:${ip}`);
}

/** 這個 IP 在最近 windowSec 秒內某種嘗試的次數，以及最早一次的時間 */
export async function recentAttempts(db: SupabaseClient, kind: AttemptKind, ip: string, windowSec: number) {
  const since = new Date(Date.now() - windowSec * 1000).toISOString();
  const { data, error } = await db
    .from("auth_attempts")
    .select("created_at")
    .eq("kind", kind)
    .eq("ip_hash", ip)
    .gte("created_at", since)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return { count: data.length, oldest: data[0] ? Date.parse(data[0].created_at as string) : null };
}

export async function recordAttempt(db: SupabaseClient, kind: AttemptKind, ip: string) {
  const { error } = await db.from("auth_attempts").insert({ kind, ip_hash: ip });
  if (error) throw error;
}

/**
 * 替某個使用者發一張「一次性登入憑證」：瀏覽器拿到後呼叫 supabase.auth.verifyOtp 就會登入成這個人。
 * 不會寄任何信（generateLink 只產生連結，不寄送）。
 */
export async function issueLoginToken(db: SupabaseClient, email: string): Promise<string> {
  const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) throw error ?? new Error("沒有拿到登入憑證");
  return data.properties.hashed_token;
}

/** 從請求的 Authorization: Bearer <token> 找出是哪個已登入的使用者 */
export async function userFromRequest(db: SupabaseClient, request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

export type AttemptKind = "register" | "pair_fail" | "friend_fail";

export const json = (body: unknown, status = 200) => Response.json(body, { status });
