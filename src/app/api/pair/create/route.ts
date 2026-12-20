// 在原本的裝置按「產生臨時密碼」：6 位數、10 分鐘、只能用一次；重新產生會讓舊的失效。
import { PAIR_VALID_MS } from "@/lib/pairRules";
import { getAdmin, hmac, json, sixDigits, userFromRequest } from "@/lib/server/supabaseAdmin";

export async function POST(request: Request) {
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);

  try {
    const user = await userFromRequest(db, request);
    if (!user) return json({ error: "not_signed_in" }, 401);

    const { data: profile } = await db.from("profiles").select("id").eq("id", user.id).maybeSingle();
    if (!profile) return json({ error: "no_profile" }, 400);

    const now = new Date();
    // 舊的臨時密碼全部作廢
    const { error: expireError } = await db
      .from("pair_codes")
      .update({ used_at: now.toISOString() })
      .eq("user_id", user.id)
      .is("used_at", null);
    if (expireError) throw expireError;

    // 避免剛好和別人還有效的臨時密碼一樣
    for (let i = 0; i < 10; i++) {
      const code = sixDigits();
      const codeHash = hmac(`pair:${code}`);
      const { data: clash } = await db
        .from("pair_codes")
        .select("id")
        .eq("code_hash", codeHash)
        .is("used_at", null)
        .gt("expires_at", now.toISOString())
        .limit(1);
      if (clash && clash.length > 0) continue;

      const expiresAt = new Date(now.getTime() + PAIR_VALID_MS);
      const { error } = await db
        .from("pair_codes")
        .insert({ user_id: user.id, code_hash: codeHash, expires_at: expiresAt.toISOString() });
      if (error) throw error;
      return json({ code, expiresAt: expiresAt.getTime() });
    }
    return json({ error: "busy" }, 503);
  } catch (e) {
    console.error("pair create failed", e);
    return json({ error: "server" }, 500);
  }
}
