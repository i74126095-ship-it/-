// 視訊用的「轉接伺服器」（TURN）帳號：兩台裝置在不同網路、無法直接連線時，影像改由轉接伺服器轉送。
// 支援 Metered（免費方案不用信用卡，目前使用）與 Cloudflare。金鑰只放在伺服器，只發給已登入的使用者。
// 都沒設定時回傳空的，網站照樣用直連（同一個網路通常沒問題）。
import { getAdmin, json, userFromRequest } from "@/lib/server/supabaseAdmin";

type IceServer = { urls: string | string[]; username?: string; credential?: string };

export async function POST(request: Request) {
  const keyId = process.env.CLOUDFLARE_TURN_KEY_ID;
  const token = process.env.CLOUDFLARE_TURN_API_TOKEN;
  const db = getAdmin();
  if (!db) return json({ error: "config" }, 500);
  const user = await userFromRequest(db, request);
  if (!user) return json({ error: "not_signed_in" }, 401);
  const meteredApp = process.env.METERED_APP_NAME;
  const meteredKey = process.env.METERED_API_KEY;

  // Metered 固定帳號（新版後台給的 username / password），轉接伺服器在東亞
  const meteredUser = process.env.METERED_TURN_USERNAME;
  const meteredPass = process.env.METERED_TURN_PASSWORD;
  if (meteredUser && meteredPass) {
    const host = process.env.METERED_TURN_HOST || "asia-east.relay.metered.ca";
    const auth = { username: meteredUser, credential: meteredPass };
    return json({
      iceServers: [
        { urls: "stun:stun.relay.metered.ca:80" },
        { urls: `turn:${host}:80`, ...auth },
        { urls: `turn:${host}:80?transport=tcp`, ...auth },
        { urls: `turn:${host}:443`, ...auth },
        { urls: `turns:${host}:443?transport=tcp`, ...auth },
      ],
    });
  }

  if (meteredApp && meteredKey) {
    try {
      const res = await fetch(
        `https://${encodeURIComponent(meteredApp)}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(meteredKey)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error(`Metered TURN ${res.status}: ${await res.text()}`);
      const list = (await res.json()) as IceServer[];
      return json({ iceServers: list.filter((s) => s && s.urls) });
    } catch (e) {
      console.error("metered turn failed", e);
      return json({ iceServers: [] });
    }
  }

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
