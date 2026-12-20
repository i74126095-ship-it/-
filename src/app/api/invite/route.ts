// 發出邀請：只能邀請好友；同時只會有一個自己發出的邀請（新的會取消舊的）。
import { INVITE_TIMEOUT_SECONDS } from "@/lib/limits";
import { getAdmin, json, userFromRequest } from "@/lib/server/supabaseAdmin";

export async function POST(request: Request) {
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);
  let to = "";
  try {
    const body = (await request.json()) as { to?: unknown };
    to = typeof body.to === "string" ? body.to : "";
  } catch {
    /* 下面處理 */
  }
  try {
    const user = await userFromRequest(db, request);
    if (!user) return json({ error: "not_signed_in" }, 401);
    if (!to || to === user.id) return json({ error: "bad_request" }, 400);

    const { data: friend, error: fError } = await db
      .from("friendships")
      .select("friend_id")
      .eq("user_id", user.id)
      .eq("friend_id", to)
      .maybeSingle();
    if (fError) throw fError;
    if (!friend) return json({ error: "not_friend" }, 403);

    // 自己之前還在等的邀請一律取消
    await db
      .from("invitations")
      .update({ status: "cancelled" })
      .eq("from_user", user.id)
      .eq("status", "pending");

    const expiresAt = new Date(Date.now() + INVITE_TIMEOUT_SECONDS * 1000).toISOString();
    const { data, error } = await db
      .from("invitations")
      .insert({ from_user: user.id, to_user: to, mode: "direct", expires_at: expiresAt })
      .select("id")
      .single();
    if (error) throw error;
    return json({ id: data.id });
  } catch (e) {
    console.error("invite failed", e);
    return json({ error: "server" }, 500);
  }
}
