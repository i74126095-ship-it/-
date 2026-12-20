// 結束對戰：標記結束（任一位玩家都可以）。
import { getAdmin, json, userFromRequest } from "@/lib/server/supabaseAdmin";

export async function POST(request: Request) {
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);
  let matchId = "";
  try {
    const body = (await request.json()) as { matchId?: unknown };
    matchId = typeof body.matchId === "string" ? body.matchId : "";
  } catch {
    /* 下面處理 */
  }
  try {
    const user = await userFromRequest(db, request);
    if (!user) return json({ error: "not_signed_in" }, 401);
    const { data: match } = await db
      .from("matches")
      .select("id, player_a, player_b, status")
      .eq("id", matchId)
      .maybeSingle();
    if (!match || ![match.player_a, match.player_b].includes(user.id)) return json({ error: "not_found" }, 404);
    if (match.status === "active") {
      await db.from("matches").update({ status: "finished", ended_at: new Date().toISOString() }).eq("id", match.id);
    }
    return json({ ok: true });
  } catch (e) {
    console.error("match end failed", e);
    return json({ error: "server" }, 500);
  }
}
