"use client";

import { MAX_MATCHES_PER_DAY, REST_BETWEEN_MATCHES_MIN } from "@/lib/limits";
import { createStore } from "@/lib/store";
import type { Friend } from "@/data/demo";

/** 台灣日期，例如 2026-12-01 */
export const todayKey = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });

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
  extraFriends: [],
  streak: 2,
  weekScore: 38,
  lastWeekScore: 30,
  totalScore: 84,
  badges: [],
};

export const app = createStore<AppState>(INITIAL_APP, "senior-app-v1");

/** 日期換了就把每日欄位歸零 */
export function rollDay() {
  const today = todayKey();
  if (app.get().dayKey !== today) {
    app.set({ dayKey: today, feeling: null, level: 0, matchesToday: 0, discomfortToday: 0 });
  }
}

/** 兩場之間還要休息幾秒（0 = 可以了） */
export function cooldownLeftSec(s: AppState, now = Date.now()) {
  if (!s.lastMatchEndedAt) return 0;
  const left = s.lastMatchEndedAt + REST_BETWEEN_MATCHES_MIN * 60_000 - now;
  return Math.max(0, Math.ceil(left / 1000));
}

export const reachedDailyLimit = (s: AppState) => s.matchesToday >= MAX_MATCHES_PER_DAY;

// ── 暫時狀態（不存檔）：收到邀請、配對前檢查 ──
export type Gate = { kind: "direct" | "random" | "accept"; friend?: Friend } | null;
export const ui = createStore<{ incomingInvite: Friend | null; gate: Gate }>({
  incomingInvite: null,
  gate: null,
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
