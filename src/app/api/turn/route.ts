// 視訊用的「轉接伺服器」（TURN）臨時帳號：兩台裝置在不同網路、無法直接連線時，影像改由 Cloudflare 轉送。
// Cloudflare 的金鑰只放在伺服器；這裡發給已登入的使用者 4 小時有效的臨時帳號。
// 沒設定金鑰時回傳空的，網站照樣用直連（同一個網路通常沒問題）。
import { getAdmin, json, userFromRequest } from "@/lib/server/supabaseAdmin";

type IceServer = { urls: string | string[]; username?: string; credential?: string };

export async function POST(request: Request) {
  const keyId = process.env.CLOUDFLARE_TURN_KEY_ID;
  const token = process.env.CLOUDFLARE_TURN_API_TOKEN;
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);
  const user = await userFromRequest(db, request);
  if (!user) return json({ error: "not_signed_in" }, 401);
  if (!keyId || !token) return json({ iceServers: [] });

  try {
    const res = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: 4 * 3600 }),
    });
    if (!res.ok) throw new Error(`Cloudflare TURN ${res.status}: ${await res.text()}`);
    const body = (await res.json()) as { iceServers: IceServer | IceServer[] };
    const list = Array.isArray(body.iceServers) ? body.iceServers : [body.iceServers];
    // 瀏覽器會擋 53 埠，留著只會拖慢連線
    const iceServers = list
      .map((s) => ({ ...s, urls: (Array.isArray(s.urls) ? s.urls : [s.urls]).filter((u) => !/:53(\?|$)/.test(u)) }))
      .filter((s) => s.urls.length > 0);
    return json({ iceServers });
  } catch (e) {
    console.error("turn failed", e);
    return json({ iceServers: [] });
  }
}
