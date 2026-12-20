// 在新裝置輸入臨時密碼：對了就回傳同一個人的一次性登入憑證，這組密碼馬上作廢。
// 同一個網路 1 分鐘內輸錯 5 次，要等 1 分鐘才能再試。
import { PAIR_MAX_WRONG_PER_MIN } from "@/lib/pairRules";
import { getAdmin, hmac, ipHash, issueLoginToken, json, recentAttempts, recordAttempt } from "@/lib/server/supabaseAdmin";

export async function POST(request: Request) {
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);

  let code = "";
  try {
    const body = (await request.json()) as { code?: unknown };
    code = typeof body.code === "string" ? body.code : "";
  } catch {
    /* 下面當成輸入錯誤 */
  }

  try {
    const ip = ipHash(request);
    const { count, oldest } = await recentAttempts(db, "pair_fail", ip, 60);
    if (count >= PAIR_MAX_WRONG_PER_MIN) {
      const waitSec = oldest ? Math.max(1, Math.ceil((oldest + 60_000 - Date.now()) / 1000)) : 60;
      return json({ error: "locked", waitSec }, 429);
    }

    const wrong = async () => {
      await recordAttempt(db, "pair_fail", ip);
      return json({ error: "wrong" }, 400);
    };
    if (!/^[0-9]{6}$/.test(code)) return wrong();

    // 用「還沒用過」當條件一次更新，兩台同時輸入也只有一台會成功
    const { data: hit, error } = await db
      .from("pair_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("code_hash", hmac(`pair:${code}`))
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("user_id");
    if (error) throw error;
    if (!hit || hit.length === 0) return wrong();

    const { data: userData, error: userError } = await db.auth.admin.getUserById(hit[0].user_id as string);
    if (userError || !userData.user?.email) throw userError ?? new Error("找不到帳號");

    return json({ tokenHash: await issueLoginToken(db, userData.user.email) });
  } catch (e) {
    console.error("pair redeem failed", e);
    return json({ error: "server" }, 500);
  }
}
