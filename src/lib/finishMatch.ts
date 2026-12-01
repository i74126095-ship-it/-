"use client";

import { app } from "@/lib/appState";
import { type RoundRecord, totals } from "@/lib/gameMachine";

export type MatchResult = {
  rounds: RoundRecord[];
  partner: string;
  stopped: boolean;
  newBadges: string[];
};

const KEY = "senior-result";

/** 一場結束：更新今天場數、連續天數、本週得分、徽章，並把結果留給結算頁 */
export function finishMatch(rounds: RoundRecord[], partner: string, stopped: boolean): MatchResult {
  const s = app.get();
  const mine = totals(rounds).me;
  const streak = s.matchesToday === 0 ? s.streak + 1 : s.streak;
  const totalScore = s.totalScore + mine;

  const earned = new Set(s.badges);
  earned.add("first_match");
  if (rounds.some((r) => r.pickerIsMe)) earned.add("first_pick");
  if (streak >= 3) earned.add("streak_3");
  if (streak >= 7) earned.add("streak_7");
  if (totalScore >= 100) earned.add("score_100");
  const badges = [...earned];
  const newBadges = badges.filter((b) => !s.badges.includes(b));

  app.set({
    matchesToday: s.matchesToday + 1,
    lastMatchEndedAt: Date.now(),
    weekScore: s.weekScore + mine,
    totalScore,
    streak,
    badges,
  });
  const result: MatchResult = { rounds, partner, stopped, newBadges };
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(result));
  } catch {
    /* ignore */
  }
  return result;
}

export function readMatchResult(): MatchResult | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as MatchResult) : null;
  } catch {
    return null;
  }
}

export function clearMatchResult() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
