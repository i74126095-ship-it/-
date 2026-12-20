// 用好友碼加好友。先查（confirm: false）→ 讓長輩確認名字 → 再加（confirm: true）。
// 好友關係是雙向的：A 加 B 時，(A,B) 與 (B,A) 兩筆都寫入。
// 同一個網路 1 分鐘內查錯 10 次要等，避免有人亂猜好友碼。
import { getAdmin, ipHash, json, recentAttempts, recordAttempt, userFromRequest } from "@/lib/server/supabaseAdmin";

const MAX_WRONG_PER_MIN = 10;

export async function POST(request: Request) {
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);

  let code = "";
  let confirm = false;
  try {
    const body = (await request.json()) as { code?: unknown; confirm?: unknown };
    code = typeof body.code === "string" ? body.code : "";
    confirm = body.confirm === true;
  } catch {
    /* 下面當成號碼錯誤 */
  }

  try {
    const user = await userFromRequest(db, request);
    if (!user) return json({ error: "not_signed_in" }, 401);

    const ip = ipHash(request);
    const { count, oldest } = await recentAttempts(db, "friend_fail", ip, 60);
    if (count >= MAX_WRONG_PER_MIN) {
      const waitSec = oldest ? Math.max(1, Math.ceil((oldest + 60_000 - Date.now()) / 1000)) : 60;
      return json({ error: "locked", waitSec }, 429);
    }

    const notFound = async () => {
      await recordAttempt(db, "friend_fail", ip);
      return json({ error: "not_found" }, 404);
    };
    if (!/^[0-9]{6}$/.test(code)) return notFound();

    const { data: target, error: findError } = await db
      .from("profiles")
      .select("id, nickname, friend_code")
      .eq("friend_code", code)
      .maybeSingle();
    if (findError) throw findError;
    if (!target) return notFound();
    if (target.id === user.id) return json({ error: "self" }, 400);

    const friend = { id: target.id as string, nickname: target.nickname as string, code: target.friend_code as string };

    const { data: existing, error: existError } = await db
      .from("friendships")
      .select("friend_id")
      .eq("user_id", user.id)
      .eq("friend_id", friend.id)
      .maybeSingle();
    if (existError) throw existError;
    if (existing) return json({ error: "already", friend }, 409);

    if (!confirm) return json({ friend });

    const { data: me } = await db.from("profiles").select("id").eq("id", user.id).maybeSingle();
    if (!me) return json({ error: "no_profile" }, 400);

    const { error: insertError } = await db.from("friendships").upsert(
      [
        { user_id: user.id, friend_id: friend.id },
        { user_id: friend.id, friend_id: user.id },
      ],
      { onConflict: "user_id,friend_id", ignoreDuplicates: true },
    );
    if (insertError) throw insertError;
    return json({ friend, added: true });
  } catch (e) {
    console.error("friend add failed", e);
    return json({ error: "server" }, 500);
  }
}
