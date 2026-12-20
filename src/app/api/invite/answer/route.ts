// 回覆邀請：接受、現在不方便、（發出的人）取消。
// 接受用「還是 pending 才更新」一次完成：同一個人好幾台裝置同時按，只有一台會成功。
// 接受成功後建立對戰，把 match_id 寫回邀請，發出邀請的人就會即時收到。
import { getAdmin, json, userFromRequest } from "@/lib/server/supabaseAdmin";

type Action = "accept" | "decline" | "cancel";

export async function POST(request: Request) {
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);
  let id = "";
  let action: Action | "" = "";
  try {
    const body = (await request.json()) as { id?: unknown; action?: unknown };
    id = typeof body.id === "string" ? body.id : "";
    action = body.action === "accept" || body.action === "decline" || body.action === "cancel" ? body.action : "";
  } catch {
    /* 下面處理 */
  }
  if (!id || !action) return json({ error: "bad_request" }, 400);

  try {
    const user = await userFromRequest(db, request);
    if (!user) return json({ error: "not_signed_in" }, 401);
    const now = new Date().toISOString();

    if (action !== "accept") {
      const { data, error } = await db
        .from("invitations")
        .update({ status: action === "cancel" ? "cancelled" : "declined" })
        .eq("id", id)
        .eq(action === "cancel" ? "from_user" : "to_user", user.id)
        .eq("status", "pending")
        .select("id");
      if (error) throw error;
      return json({ ok: true, changed: (data ?? []).length > 0 });
    }

    const { data: claimed, error: claimError } = await db
      .from("invitations")
      .update({ status: "accepted" })
      .eq("id", id)
      .eq("to_user", user.id)
      .eq("status", "pending")
      .gt("expires_at", now)
      .select("id, from_user, to_user");
    if (claimError) throw claimError;
    if (!claimed || claimed.length === 0) {
      const { data: inv } = await db.from("invitations").select("status").eq("id", id).maybeSingle();
      // accepted = 另一台裝置已經接受；其他 = 對方取消或時間到了
      return json({ error: inv?.status === "accepted" ? "taken" : "gone" }, 409);
    }
    const inv = claimed[0];

    const { data: match, error: matchError } = await db
      .from("matches")
      .insert({ player_a: inv.from_user, player_b: inv.to_user })
      .select("id")
      .single();
    if (matchError) throw matchError;

    const { error: linkError } = await db.from("invitations").update({ match_id: match.id }).eq("id", id);
    if (linkError) throw linkError;

    return json({ matchId: match.id });
  } catch (e) {
    console.error("invite answer failed", e);
    return json({ error: "server" }, 500);
  }
}
