// 「一天」的分界是台灣時間早上 5:00（不是午夜）。
// 每天的場數、身體狀況、動作等級，以及「不舒服」之後的休息，都在早上 5:00 重新計算。
// 台灣沒有日光節約時間，固定是 UTC+8，所以可以直接用加減小時計算。

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TAIPEI = 8 * HOUR;
/** 一天從早上 5 點開始 */
export const RESET_HOUR = 5;
const SHIFT = TAIPEI - RESET_HOUR * HOUR; // 把「5:00」移到 UTC 的 0:00

/** 這個時間點屬於哪一天，例如 2026-12-01；台灣時間 05:00 之前算前一天 */
export const dayKeyAt = (ms: number) => new Date(ms + SHIFT).toISOString().slice(0, 10);

/** 下一次重新計算的時間點（台灣時間早上 5:00） */
export const nextResetAt = (ms: number) => (Math.floor((ms + SHIFT) / DAY) + 1) * DAY - SHIFT;

/** 給畫面用的文字：「今天早上 5:00」（凌晨 0～5 點時）或「明天早上 5:00」 */
export function nextResetLabel(ms: number) {
  const sameDate =
    new Date(ms + TAIPEI).toISOString().slice(0, 10) === new Date(nextResetAt(ms) + TAIPEI).toISOString().slice(0, 10);
  return `${sameDate ? "今天" : "明天"}早上 5:00`;
}
