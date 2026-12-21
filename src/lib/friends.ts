"use client";

// 好友：設定好 Supabase 時讀寫資料庫＋在線狀態；還沒設定時用示範資料。
import { useEffect, useState } from "react";
import { DEMO_FRIENDS, type Friend } from "@/data/demo";
import { app } from "@/lib/appState";
import { presence } from "@/lib/presence";
import { getSupabase } from "@/lib/supabase/client";

export type FindResult =
  | { ok: true; friend: Friend }
  | { ok: false; reason: "self" | "already" | "not_found" | "network" | "server" }
  | { ok: false; reason: "locked"; waitSec: number };

async function callAdd(code: string, confirm: boolean): Promise<FindResult> {
  const supabase = getSupabase()!;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return { ok: false, reason: "server" };
    const res = await fetch("/api/friends/add", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ code, confirm }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      waitSec?: number;
      friend?: { id: string; nickname: string; code: string };
    };
    if (res.ok && body.friend) return { ok: true, friend: { ...body.friend, status: "offline" } };
    if (body.error === "locked") return { ok: false, reason: "locked", waitSec: Number(body.waitSec) || 60 };
    if (body.error === "self" || body.error === "already" || body.error === "not_found") {
      return { ok: false, reason: body.error };
    }
    return { ok: false, reason: "server" };
  } catch (e) {
    console.error(e);
    return { ok: false, reason: e instanceof TypeError ? "network" : "server" };
  }
}

/** 用好友碼找人（還沒加） */
export async function findFriend(code: string, myCode: string): Promise<FindResult> {
  if (code === myCode) return { ok: false, reason: "self" };
  if (getSupabase()) return callAdd(code, false);
  // 示範版：任何其他 6 位數都當成新朋友
  if ([...DEMO_FRIENDS, ...app.get().extraFriends].some((f) => f.code === code)) return { ok: false, reason: "already" };
  if (code === "000000") return { ok: false, reason: "not_found" };
  return { ok: true, friend: { id: `new-${code}`, nickname: `新朋友 ${code.slice(-3)}`, status: "online", code } };
}

/** 確認後加為好友 */
export async function addFriend(friend: Friend): Promise<FindResult> {
  if (getSupabase()) return callAdd(friend.code, true);
  if (!app.get().extraFriends.some((f) => f.code === friend.code)) {
    app.set((s) => ({ extraFriends: [...s.extraFriends, friend] }));
  }
  return { ok: true, friend };
}

/** 找不到、已經是好友…… → 給長輩看的話 */
export function findErrorText(r: Exclude<FindResult, { ok: true }>): string {
  switch (r.reason) {
    case "self":
      return "這是您自己的號碼。請輸入朋友的好友碼。";
    case "already":
      return "這位已經是您的好友了。";
    case "not_found":
      return "找不到這組號碼。請朋友再把好友碼念一次。";
    case "locked":
      return `試太多次了，請等 ${r.waitSec} 秒再試。`;
    case "network":
      return "連不上網路，請確認網路後再按一次。";
    default:
      return "系統忙碌中，請過一下再按一次。";
  }
}

type Row = { nickname: string; friend_code: string; id: string };

/** 好友列表（含在線狀態）。loading 時 friends 為 null */
export function useFriends(): { friends: Friend[] | null; reload: () => void } {
  const supabase = getSupabase();
  const extra = app.use().extraFriends;
  const online = presence.use().online;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) return;
      const { data, error } = await supabase
        .from("friendships")
        .select("created_at, friend:profiles!friendships_friend_id_fkey(id, nickname, friend_code)")
        .eq("user_id", uid)
        .order("created_at", { ascending: true });
      if (cancelled) return;
      if (error) {
        console.error(error);
        setRows([]);
        return;
      }
      setRows(
        (data ?? [])
          .map((r) => (Array.isArray(r.friend) ? r.friend[0] : r.friend) as Row | null)
          .filter((f): f is Row => Boolean(f)),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, tick]);

  const reload = () => setTick((n) => n + 1);
  if (!supabase) return { friends: [...DEMO_FRIENDS, ...extra], reload };
  if (!rows) return { friends: null, reload };
  const order = { online: 0, in_match: 1, resting: 2, offline: 3 } as const;
  const friends = rows
    .map((r) => ({ id: r.id, nickname: r.nickname, code: r.friend_code, status: online[r.id] ?? "offline" }))
    .sort((a, b) => order[a.status] - order[b.status]);
  return { friends, reload };
}

// 還沒登入就點了朋友的連結：先記住好友碼，登入（輸入臨時密碼）後回首頁時接著加
const PENDING = "senior-pending-friend";
export function rememberPendingFriend(code: string) {
  try {
    window.sessionStorage.setItem(PENDING, code);
  } catch {
    /* ignore */
  }
}
export function takePendingFriend(): string | null {
  try {
    const c = window.sessionStorage.getItem(PENDING);
    window.sessionStorage.removeItem(PENDING);
    return c && /^[0-9]{6}$/.test(c) ? c : null;
  } catch {
    return null;
  }
}
