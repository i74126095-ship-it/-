"use client";

// 在線狀態：登入後加入同一個 Realtime Presence 頻道，用自己的 id 當 key。
// 只公開「id → 狀態」，不含暱稱；好友列表再用 id 對到名字。
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createStore } from "@/lib/store";
import { getSupabase } from "@/lib/supabase/client";
import type { PresenceStatus } from "@/types";

type Online = Record<string, PresenceStatus>;

export const presence = createStore<{ online: Online }>({ online: {} });

let channel: RealtimeChannel | null = null;
let myId: string | null = null;
let myStatus: PresenceStatus = "online";

function readState(ch: RealtimeChannel) {
  const state = ch.presenceState<{ status?: PresenceStatus }>();
  const online: Online = {};
  for (const [id, metas] of Object.entries(state)) {
    // 同一個人多台裝置：任一台在對戰中就算對戰中，否則任一台在線就算在線
    const all = metas.map((m) => m.status ?? "online");
    online[id] = all.includes("in_match") ? "in_match" : all.includes("online") ? "online" : (all[0] ?? "online");
  }
  presence.set({ online });
}

/** 登入後呼叫一次；換人或登出時傳 null */
export function startPresence(userId: string | null) {
  const supabase = getSupabase();
  if (!supabase || userId === myId) return;
  if (channel) {
    supabase.removeChannel(channel);
    channel = null;
    presence.set({ online: {} });
  }
  myId = userId;
  if (!userId) return;
  const ch = supabase.channel("online-users", { config: { presence: { key: userId } } });
  ch.on("presence", { event: "sync" }, () => readState(ch)).subscribe((status) => {
    if (status === "SUBSCRIBED") ch.track({ status: myStatus });
  });
  channel = ch;
}

/** 改變自己的狀態（在線／休息中／對戰中） */
export function setMyStatus(status: PresenceStatus) {
  if (status === myStatus) return;
  myStatus = status;
  channel?.track({ status });
}
