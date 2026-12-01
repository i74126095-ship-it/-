"use client";

import { app } from "@/lib/appState";

export type SoundName = "invite" | "turn" | "score" | "roundEnd" | "test";

const PATTERN: Record<SoundName, number[]> = {
  invite: [660, 880, 660, 880],
  turn: [523, 659],
  score: [784, 988],
  roundEnd: [659, 523, 392],
  test: [523, 659, 784],
};

let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === "undefined") return null;
  ctx ??= new (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  return ctx;
}

/** 瀏覽器規定要先點過畫面才能出聲；在按鈕裡呼叫即可解鎖 */
export function unlockSound() {
  void audio()?.resume();
}

/** 播放提示音；設定裡關閉時不出聲（forced = 測試聲音用） */
export function play(name: SoundName, forced = false) {
  if (!forced && !app.get().soundOn) return;
  const c = audio();
  if (!c) return;
  void c.resume();
  PATTERN[name].forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    const t = c.currentTime + i * 0.2;
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  });
}
