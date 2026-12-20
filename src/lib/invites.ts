"use client";

// 邀請：發出、回覆、即時收到。
// 規則：同一個人所有開著網站的裝置都會跳出邀請；只有第一台按「接受」的會成功，
// 其他裝置會收到「已經不是 pending」的更新，邀請畫面自動關掉。
import type { RealtimeChannel } from "@supabase/supabase-js";
import type { Friend } from "@/data/demo";
import { authedPost } from "@/lib/api";
import { ui } from "@/lib/appState";
import { getSupabase } from "@/lib/supabase/client";

export type InviteRow = {
  id: string;
  from_user: string;
  to_user: string;
  status: "pending" | "accepted" | "declined" | "expired" | "cancelled";
  expires_at: string;
  match_id: string | null;
};

export async function sendInvite(to: string): Promise<{ id: string } | { error: string }> {
  try {
    const r = await authedPost<{ id: string }>("/api/invite", { to });
    return r.ok ? { id: r.data.id } : { error: r.data.error ?? "server" };
  } catch {
    return { error: "network" };
  }
}

export async function answerInvite(
  id: string,
  action: "accept" | "decline" | "cancel",
): Promise<{ matchId?: string } | { error: string }> {
  try {
    const r = await authedPost<{ matchId?: string }>("/api/invite/answer", { id, action });
    return r.ok ? { matchId: r.data.matchId } : { error: r.data.error ?? "server" };
  } catch {
    return { error: "network" };
  }
}

/** 接受失敗時給長輩看的話 */
export function acceptErrorText(error: string) {
  if (error === "taken") return "您已經在另一台裝置接受了這個邀請。";
  if (error === "gone") return "這個邀請已經取消或過期了。";
  if (error === "network") return "連不上網路，請確認網路後再試一次。";
  return "系統忙碌中，請過一下再試一次。";
}

/** 看某一筆邀請的變化（發出邀請的人用來知道對方接受了沒） */
export function watchInvite(id: string, onChange: (row: InviteRow) => void): () => void {
  const supabase = getSupabase();
  if (!supabase) return () => {};
  const ch = supabase
    .channel(`invite-${id}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "invitations", filter: `id=eq.${id}` },
      (p) => onChange(p.new as InviteRow),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(ch);
  };
}

let inbox: RealtimeChannel | null = null;
let inboxUser: string | null = null;

async function showInvite(row: InviteRow) {
  const supabase = getSupabase();
  if (!supabase || row.status !== "pending" || Date.parse(row.expires_at) <= Date.now()) return;
  const { data } = await supabase.from("profiles").select("id, nickname, friend_code").eq("id", row.from_user).maybeSingle();
  if (!data) return;
  const friend: Friend = { id: data.id, nickname: data.nickname, code: data.friend_code, status: "online" };
  ui.set({ incomingInvite: { ...friend, inviteId: row.id, expiresAt: Date.parse(row.expires_at) } });
}

function closeIfGone(row: InviteRow) {
  if (row.status === "pending") return;
  const s = ui.get();
  if (s.incomingInvite?.inviteId === row.id) ui.set({ incomingInvite: null });
  // 別台裝置已經接受（或對方取消）：這台正在問身體狀況的視窗也關掉
  if (s.gate?.kind === "accept" && s.gate.friend?.inviteId === row.id) {
    ui.set({ gate: null, notice: row.status === "accepted" ? "您已經在另一台裝置接受了邀請。" : "" });
  }
}

/** 登入後開始接收邀請；登出時傳 null */
export async function startInbox(userId: string | null) {
  const supabase = getSupabase();
  if (!supabase || userId === inboxUser) return;
  if (inbox) {
    supabase.removeChannel(inbox);
    inbox = null;
  }
  inboxUser = userId;
  if (!userId) return;
  inbox = supabase
    .channel(`inbox-${userId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "invitations", filter: `to_user=eq.${userId}` },
      (p) => void showInvite(p.new as InviteRow),
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "invitations", filter: `to_user=eq.${userId}` },
      (p) => closeIfGone(p.new as InviteRow),
    )
    .subscribe();
  // 打開網站時已經有人在等：也要跳出來
  const { data } = await supabase
    .from("invitations")
    .select("*")
    .eq("to_user", userId)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1);
  if (data?.[0]) void showInvite(data[0] as InviteRow);
}
