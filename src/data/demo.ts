// 示範資料：好友、排行榜、徽章。接上資料庫之後會被真實資料取代。
import type { PresenceStatus } from "@/types";

export type Friend = { id: string; nickname: string; status: PresenceStatus; code: string };

export const DEMO_FRIENDS: Friend[] = [
  { id: "f1", nickname: "林阿姨", status: "online", code: "315204" },
  { id: "f2", nickname: "陳爺爺", status: "in_match", code: "208841" },
  { id: "f3", nickname: "黃奶奶", status: "online", code: "774310" },
  { id: "f4", nickname: "張伯伯", status: "offline", code: "560927" },
  { id: "f5", nickname: "周阿嬤", status: "resting", code: "913675" },
];

export const DEMO_WEEK: { nickname: string; thisWeek: number; lastWeek: number }[] = [
  { nickname: "林阿姨", thisWeek: 52, lastWeek: 41 },
  { nickname: "陳爺爺", thisWeek: 47, lastWeek: 50 },
  { nickname: "黃奶奶", thisWeek: 33, lastWeek: 12 },
  { nickname: "張伯伯", thisWeek: 21, lastWeek: 24 },
  { nickname: "周阿嬤", thisWeek: 9, lastWeek: 15 },
];

export const BADGES: Record<string, { name: string; hint: string }> = {
  first_match: { name: "第一次完成一場", hint: "完成人生第一場運動" },
  streak_3: { name: "連續 3 天", hint: "連續 3 天都有運動" },
  streak_7: { name: "連續 7 天", hint: "連續 7 天都有運動" },
  score_100: { name: "累積 100 分", hint: "總分累積到 100 分" },
  first_pick: { name: "第一次出題", hint: "第一次幫朋友出題" },
  invite_3: { name: "邀請 3 位好友", hint: "邀請 3 位朋友一起來" },
};
