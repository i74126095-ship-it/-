"use client";

// 示範版登入：好友碼 + 6 位數密碼，資料只存在這個瀏覽器。
// 接上資料庫後會換成 Supabase（好友碼當帳號、密碼當密碼），畫面不變。
import { DEMO_FRIENDS } from "@/data/demo";
import type { Profile } from "@/types";

type Account = { profile: Profile; pin: string };
const ACCOUNTS = "senior-preview-accounts";
export const PREVIEW_KEY = "senior-preview-profile";
const MAX_WRONG = 5; // 1 分鐘內最多錯 5 次
let wrong: number[] = [];

function read(): Account[] {
  try {
    return JSON.parse(window.localStorage.getItem(ACCOUNTS) ?? "[]") as Account[];
  } catch {
    return [];
  }
}
function write(list: Account[]) {
  try {
    window.localStorage.setItem(ACCOUNTS, JSON.stringify(list));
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

/** 註冊：產生不重複的 6 位數好友碼，並記下密碼 */
export function registerPreview(nickname: string, pin: string): Profile {
  const list = read();
  const taken = new Set([...list.map((a) => a.profile.friend_code), ...DEMO_FRIENDS.map((f) => f.code)]);
  let code = "";
  do code = String(Math.floor(Math.random() * 900000) + 100000);
  while (taken.has(code));
  const profile: Profile = { id: `preview-${code}`, nickname, friend_code: code, created_at: new Date().toISOString() };
  write([...list, { profile, pin }]);
  setCurrent(profile);
  return profile;
}

export type LoginResult = { ok: true } | { ok: false; reason: "wrong" | "locked"; waitSec?: number };

/** 換裝置登入：好友碼 + 密碼。連續錯 5 次要等 1 分鐘。 */
export function loginPreview(code: string, pin: string): LoginResult {
  const now = Date.now();
  wrong = wrong.filter((t) => now - t < 60_000);
  if (wrong.length >= MAX_WRONG) {
    return { ok: false, reason: "locked", waitSec: Math.ceil((60_000 - (now - wrong[0])) / 1000) };
  }
  const acc = read().find((a) => a.profile.friend_code === code && a.pin === pin);
  if (!acc) {
    wrong.push(now);
    return { ok: false, reason: "wrong" };
  }
  setCurrent(acc.profile);
  return { ok: true };
}
