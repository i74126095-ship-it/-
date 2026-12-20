"use client";

import { useSyncExternalStore } from "react";
import { dayKeyAt, nextResetAt } from "@/lib/day";
import { MAX_MATCHES_PER_DAY, REST_BETWEEN_MATCHES_MIN } from "@/lib/limits";
import { createStore } from "@/lib/store";
import type { Friend } from "@/data/demo";

/** 今天是哪一天（台灣時間早上 5:00 才換天），例如 2026-12-01 */
export const todayKey = () => dayKeyAt(Date.now());

export type AppState = {
  soundOn: boolean;
  /** 以下「每日」欄位會在日期改變時歸零 */
  dayKey: string | null;
  feeling: "ok" | "bad" | null;
  level: 0 | 1 | 2 | 3; // 0 = 還沒評估
  matchesToday: number;
  discomfortToday: number;
  /** 不分日 */
  lastMatchEndedAt: number | null;
  /** 休息到什麼時候（毫秒時間）：選「不行了」或「結束今天的運動」後，到隔天早上 5:00。時間沒到之前不能連線，重新打開網站也一樣。 */
  lockedUntil: number | null;
  extraFriends: Friend[];
  streak: number;
  weekScore: number;
  lastWeekScore: number;
  totalScore: number;
  badges: string[];
};

export const INITIAL_APP: AppState = {
  soundOn: true,
  dayKey: null,
  feeling: null,
  level: 0,
  matchesToday: 0,
  discomfortToday: 0,
  lastMatchEndedAt: null,
  lockedUntil: null,
  extraFriends: [],
  streak: 2,
  weekScore: 38,
  lastWeekScore: 30,
  totalScore: 84,
  badges: [],
};

export const app = createStore<AppState>(INITIAL_APP, "senior-app-v1");

/** 換天了（早上 5:00）就把每日欄位歸零：場數、身體狀況、等級、不舒服次數，休息模式也在這時解除 */
export function rollDay() {
  // 休息時間到了（早上 5:00）就解除
  const until = app.get().lockedUntil;
  if (until !== null && Date.now() >= until) app.set({ lockedUntil: null });
  const today = todayKey();
  const prev = app.get().dayKey;
  if (prev !== today) {
    app.set({ dayKey: today, feeling: null, level: 0, matchesToday: 0, discomfortToday: 0 });
    // 新的一天要重新問「今天身體狀況如何？」
    if (prev !== null) clearFeelingAsked();
  }
}

/** 開始休息：連線功能關閉，到隔天早上 5:00 才恢復 */
export function lockUntilNextReset() {
  app.set({ feeling: "bad", lockedUntil: nextResetAt(Date.now()) });
}

/** 現在是不是休息中（連線功能關閉） */
export function useLocked() {
  return useSyncExternalStore(
    app.subscribe,
    () => {
      const until = app.get().lockedUntil;
      return until !== null && Date.now() < until;
    },
    () => false,
  );
}

/** 兩場之間還要休息幾秒（0 = 可以了） */
export function cooldownLeftSec(s: AppState, now = Date.now()) {
  if (!s.lastMatchEndedAt) return 0;
  const left = s.lastMatchEndedAt + REST_BETWEEN_MATCHES_MIN * 60_000 - now;
  return Math.max(0, Math.ceil(left / 1000));
}

export const reachedDailyLimit = (s: AppState) => s.matchesToday >= MAX_MATCHES_PER_DAY;

// ── 暫時狀態（不存檔）：收到邀請、配對前檢查 ──
/** 邀請裡的好友：多帶邀請編號與到期時間（示範版沒有） */
export type InviteFriend = Friend & { inviteId?: string; expiresAt?: number };
export type Gate = { kind: "direct" | "random" | "accept"; friend?: InviteFriend } | null;
export const ui = createStore<{ incomingInvite: InviteFriend | null; gate: Gate; notice: string }>({
  incomingInvite: null,
  gate: null,
  notice: "",
});

/** 在 sessionStorage 記錄「這次打開網站已經回答過身體狀況」 */
const ASKED = "senior-feeling-asked";
export const feelingAsked = () => {
  try {
    return window.sessionStorage.getItem(ASKED) === "1";
  } catch {
    return true;
  }
};
export const clearFeelingAsked = () => {
  try {
    window.sessionStorage.removeItem(ASKED);
  } catch {
    /* ignore */
  }
};
export const markFeelingAsked = () => {
  try {
    window.sessionStorage.setItem(ASKED, "1");
  } catch {
    /* ignore */
  }
};

/** 配對對象與誰先出題，給視訊房間用 */
export function setMatchContext(partner: string, iInvited: boolean) {
  try {
    window.sessionStorage.setItem("senior-partner", partner);
    window.sessionStorage.setItem("senior-invited", iInvited ? "1" : "0");
  } catch {
    /* ignore */
  }
}
export function getMatchContext() {
  try {
    return {
      partner: window.sessionStorage.getItem("senior-partner") ?? "好友",
      iInvited: window.sessionStorage.getItem("senior-invited") !== "0",
    };
  } catch {
    return { partner: "好友", iInvited: true };
  }
}
