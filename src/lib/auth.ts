"use client";

// 註冊、產生臨時密碼、輸入臨時密碼。
// 設定好 Supabase 時走伺服器（app/api），可以真的跨裝置；還沒設定時用示範版（只存在這個瀏覽器）。
import { createPairCode, redeemPairCode, registerPreview, type PairResult } from "@/lib/previewAuth";
import { getSupabase } from "@/lib/supabase/client";

export type { PairResult };

export type AuthError = "network" | "too_many" | "server";

/** 錯誤代碼 → 給長輩看的話 */
export function authErrorText(e: AuthError): string {
  if (e === "too_many") return "這個網路剛剛建立太多帳號了，請過 10 分鐘再試。";
  if (e === "network") return "連不上網路，請確認網路後再按一次。";
  return "系統忙碌中，請過一下再按一次。";
}

async function post(path: string, body: unknown, accessToken?: string) {
  const res = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, data };
}

/** 用伺服器發的一次性憑證登入 */
async function signInWithToken(tokenHash: string) {
  const supabase = getSupabase()!;
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
  if (error) throw error;
}

/** 第一次使用：只輸入暱稱就建立帳號 */
export async function registerAccount(nickname: string): Promise<{ ok: true } | { ok: false; error: AuthError }> {
  const supabase = getSupabase();
  if (!supabase) {
    registerPreview(nickname);
    return { ok: true };
  }
  try {
    // 這台裝置已經登入（例如上次填到一半）就不用再建帳號
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      const r = await post("/api/register", {});
      if (!r.ok) return { ok: false, error: r.data.error === "too_many" ? "too_many" : "server" };
      await signInWithToken(String(r.data.tokenHash));
    }
    const { error } = await supabase.rpc("create_profile", { p_nickname: nickname });
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: e instanceof TypeError ? "network" : "server" };
  }
}

/** 在原本的裝置產生臨時密碼 */
export async function createPairCodeAny(): Promise<{ code: string; expiresAt: number } | { error: AuthError }> {
  const supabase = getSupabase();
  if (!supabase) return createPairCode() ?? { error: "server" };
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return { error: "server" };
    const r = await post("/api/pair/create", {}, token);
    if (!r.ok) return { error: "server" };
    return { code: String(r.data.code), expiresAt: Number(r.data.expiresAt) };
  } catch (e) {
    console.error(e);
    return { error: e instanceof TypeError ? "network" : "server" };
  }
}

/** 在新裝置輸入臨時密碼 */
export async function redeemPairCodeAny(code: string): Promise<PairResult | { ok: false; reason: AuthError }> {
  if (!getSupabase()) return redeemPairCode(code);
  try {
    const r = await post("/api/pair/redeem", { code });
    if (r.ok) {
      await signInWithToken(String(r.data.tokenHash));
      return { ok: true };
    }
    if (r.data.error === "locked") return { ok: false, reason: "locked", waitSec: Number(r.data.waitSec) };
    if (r.data.error === "wrong") return { ok: false, reason: "wrong" };
    return { ok: false, reason: "server" };
  } catch (e) {
    console.error(e);
    return { ok: false, reason: e instanceof TypeError ? "network" : "server" };
  }
}
