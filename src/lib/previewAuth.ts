"use client";

// 示範版登入：註冊只要暱稱；換裝置時，在原本的裝置按按鈕產生「臨時密碼」，到新裝置輸入。
// 資料只存在這個瀏覽器。正式版由伺服器產生並檢查臨時密碼（一次有效、10 分鐘過期），畫面不變。
import { DEMO_FRIENDS } from "@/data/demo";
import type { Profile } from "@/types";

const ACCOUNTS = "senior-preview-accounts";
const PAIRS = "senior-preview-pairs";
export const PREVIEW_KEY = "senior-preview-profile";
/** 臨時密碼有效多久 */
export const PAIR_VALID_MS = 10 * 60 * 1000;
const MAX_WRONG = 5; // 1 分鐘內最多輸入錯 5 次
let wrong: number[] = [];

type Pair = { code: string; profileId: string; expiresAt: number };

function readJson<T>(key: string): T[] {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "[]") as T[];
  } catch {
    return [];
  }
}
function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
function setCurrent(p: Profile | null) {
  try {
    if (p) window.localStorage.setItem(PREVIEW_KEY, JSON.stringify(p));
    else window.localStorage.removeItem(PREVIEW_KEY);
  } catch {
    /* ignore */
  }
}
function current(): Profile | null {
  try {
    const raw = window.localStorage.getItem(PREVIEW_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

/** 註冊：只要暱稱。產生不重複的 6 位數好友碼。 */
export function registerPreview(nickname: string): Profile {
  const list = readJson<Profile>(ACCOUNTS);
  const taken = new Set([...list.map((p) => p.friend_code), ...DEMO_FRIENDS.map((f) => f.code)]);
  let code = "";
  do code = String(Math.floor(Math.random() * 900000) + 100000);
  while (taken.has(code));
  const profile: Profile = { id: `preview-${code}`, nickname, friend_code: code, created_at: new Date().toISOString() };
  writeJson(ACCOUNTS, [...list, profile]);
  setCurrent(profile);
  return profile;
}

/** 在原本的裝置按按鈕：產生一組臨時密碼（6 位數、一次有效、10 分鐘過期）。重新產生會讓舊的失效。 */
export function createPairCode(): { code: string; expiresAt: number } | null {
  const me = current();
  if (!me) return null;
  const now = Date.now();
  const active = readJson<Pair>(PAIRS).filter((p) => p.expiresAt > now && p.profileId !== me.id);
  const used = new Set(active.map((p) => p.code));
  let code = "";
  do code = String(Math.floor(Math.random() * 900000) + 100000);
  while (used.has(code));
  const pair: Pair = { code, profileId: me.id, expiresAt: now + PAIR_VALID_MS };
  writeJson(PAIRS, [...active, pair]);
  return { code, expiresAt: pair.expiresAt };
}

export type PairResult = { ok: true } | { ok: false; reason: "wrong" | "locked"; waitSec?: number };

/** 在新裝置輸入臨時密碼。對了就登入同一個身分，這組密碼馬上作廢。連續錯 5 次要等 1 分鐘。 */
export function redeemPairCode(code: string): PairResult {
  const now = Date.now();
  wrong = wrong.filter((t) => now - t < 60_000);
  if (wrong.length >= MAX_WRONG) {
    return { ok: false, reason: "locked", waitSec: Math.ceil((60_000 - (now - wrong[0])) / 1000) };
  }
  const pairs = readJson<Pair>(PAIRS);
  const hit = pairs.find((p) => p.code === code && p.expiresAt > now);
  const profile = hit && readJson<Profile>(ACCOUNTS).find((p) => p.id === hit.profileId);
  if (!hit || !profile) {
    wrong.push(now);
    return { ok: false, reason: "wrong" };
  }
  writeJson(PAIRS, pairs.filter((p) => p.code !== code)); // 一次有效
  setCurrent(profile);
  return { ok: true };
}
