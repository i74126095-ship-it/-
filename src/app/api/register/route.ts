// 第一次使用：建立一個新帳號，回傳一次性登入憑證。
// 不收 Email、電話、密碼：帳號用系統自己產生、收不到信的內部信箱建立，長輩看不到也不用管。
import { randomUUID } from "node:crypto";
import { getAdmin, ipHash, issueLoginToken, json, recentAttempts, recordAttempt } from "@/lib/server/supabaseAdmin";

/** 同一個網路 10 分鐘內最多註冊幾次（防止有人大量灌帳號） */
const MAX_REGISTER_PER_10_MIN = 10;

export async function POST(request: Request) {
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);

  try {
    const ip = ipHash(request);
    const { count } = await recentAttempts(db, "register", ip, 600);
    if (count >= MAX_REGISTER_PER_10_MIN) return json({ error: "too_many" }, 429);
    await recordAttempt(db, "register", ip);

    const email = `${randomUUID()}@users.senior-exercise.invalid`;
    const { error } = await db.auth.admin.createUser({ email, email_confirm: true });
    if (error) throw error;

    return json({ tokenHash: await issueLoginToken(db, email) });
  } catch (e) {
    console.error("register failed", e);
    return json({ error: "server" }, 500);
  }
}
