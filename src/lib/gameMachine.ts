// 一場遊戲的規則（規格 4-2、5-3）。純函式，不碰畫面，方便測試。
import { MAX_ATTEMPTS_PER_REP, MAX_DISCOMFORT_PRESSES_PER_DAY, ROUND_MAX_SECONDS } from "@/lib/limits";

export const TOTAL_ROUNDS = 6; // 雙方各出題 3 次
export const GREET_SECONDS = 10;
export const COUNTDOWN_SECONDS = 3;
export const ROUND_END_SECONDS = 5;
export const REST_SECONDS = 30;

export type Phase = "greet" | "pick" | "countdown" | "perform" | "roundEnd" | "rest" | "summary";
export type EndReason = "completed" | "timeout" | "done_early" | "stopped";

export type RoundRecord = {
  roundNo: number;
  pickerIsMe: boolean;
  moveId: string;
  target: number;
  score: number;
  skipped: number;
  endReason: EndReason;
};

export type GameState = {
  phase: Phase;
  secondsLeft: number;
  paused: boolean;
  roundNo: number;
  /** 這一回合是我出題（並判斷）還是對方出題 */
  pickerIsMe: boolean;
  moveId: string | null;
  target: number;
  /** 目前第幾下（從 0 開始） */
  rep: number;
  /** 這一下還剩幾次機會 */
  chances: number;
  score: number;
  skipped: number;
  hint: string | null;
  rounds: RoundRecord[];
  discomfortPresses: number;
  stoppedToday: boolean;
};

export type Action =
  | { type: "TICK" }
  | { type: "PICK"; moveId: string; target: number }
  | { type: "PLUS" }
  | { type: "RETRY"; hint: string }
  | { type: "SKIP_REP" }
  | { type: "DONE_EARLY" }
  | { type: "NEXT" }
  | { type: "DISCOMFORT" }
  | { type: "RESUME" }
  | { type: "END_DAY" };

export function initGame(firstPickerIsMe: boolean): GameState {
  return {
    phase: "greet",
    secondsLeft: GREET_SECONDS,
    paused: false,
    roundNo: 1,
    pickerIsMe: firstPickerIsMe,
    moveId: null,
    target: 0,
    rep: 0,
    chances: MAX_ATTEMPTS_PER_REP,
    score: 0,
    skipped: 0,
    hint: null,
    rounds: [],
    discomfortPresses: 0,
    stoppedToday: false,
  };
}

function record(s: GameState, endReason: EndReason): RoundRecord {
  return {
    roundNo: s.roundNo,
    pickerIsMe: s.pickerIsMe,
    moveId: s.moveId ?? "",
    target: s.target,
    score: s.score,
    skipped: s.skipped,
    endReason,
  };
}

function endRound(s: GameState, reason: EndReason): GameState {
  return { ...s, phase: "roundEnd", secondsLeft: ROUND_END_SECONDS, hint: null, rounds: [...s.rounds, record(s, reason)] };
}

/** 做完（或跳過）一下，換下一下；全部做完就結束本回合 */
function advanceRep(s: GameState): GameState {
  if (s.rep + 1 >= s.target) return endRound(s, "completed");
  return { ...s, rep: s.rep + 1, chances: MAX_ATTEMPTS_PER_REP, hint: null };
}

function nextRound(s: GameState): GameState {
  if (s.roundNo >= TOTAL_ROUNDS) return { ...s, phase: "summary" };
  return {
    ...s,
    phase: "pick",
    roundNo: s.roundNo + 1,
    pickerIsMe: !s.pickerIsMe,
    moveId: null,
    target: 0,
    rep: 0,
    chances: MAX_ATTEMPTS_PER_REP,
    score: 0,
    skipped: 0,
    hint: null,
  };
}

export function reduce(s: GameState, a: Action): GameState {
  switch (a.type) {
    case "TICK": {
      if (s.paused || s.phase === "pick" || s.phase === "summary") return s;
      const left = s.secondsLeft - 1;
      if (left > 0) return { ...s, secondsLeft: left };
      switch (s.phase) {
        case "greet":
          return { ...s, phase: "pick", secondsLeft: 0 };
        case "countdown":
          return { ...s, phase: "perform", secondsLeft: ROUND_MAX_SECONDS };
        case "perform":
          return endRound({ ...s, secondsLeft: 0 }, "timeout");
        case "roundEnd":
          return { ...s, phase: "rest", secondsLeft: REST_SECONDS };
        case "rest":
          return nextRound(s);
        default:
          return s;
      }
    }
    case "PICK":
      if (s.phase !== "pick") return s;
      return {
        ...s,
        phase: "countdown",
        secondsLeft: COUNTDOWN_SECONDS,
        moveId: a.moveId,
        target: a.target,
        rep: 0,
        chances: MAX_ATTEMPTS_PER_REP,
        score: 0,
        skipped: 0,
        hint: null,
      };
    case "PLUS":
      if (s.phase !== "perform" || s.paused) return s;
      return advanceRep({ ...s, score: s.score + 1 });
    case "RETRY":
      // 還有機會才能「再試一次」；最後一次機會用完只能跳過
      if (s.phase !== "perform" || s.paused || s.chances <= 1) return s;
      return { ...s, chances: s.chances - 1, hint: a.hint };
    case "SKIP_REP":
      if (s.phase !== "perform" || s.paused || s.chances > 1) return s;
      return advanceRep({ ...s, skipped: s.skipped + 1 });
    case "DONE_EARLY":
      if (s.phase !== "perform" || s.paused) return s;
      return endRound(s, "done_early");
    case "NEXT":
      if (s.paused) return s;
      if (s.phase === "greet") return { ...s, phase: "pick", secondsLeft: 0 };
      if (s.phase === "roundEnd") return { ...s, phase: "rest", secondsLeft: REST_SECONDS };
      if (s.phase === "rest") return nextRound(s);
      return s;
    case "DISCOMFORT":
      if (s.phase === "summary") return s;
      return { ...s, paused: true, discomfortPresses: s.discomfortPresses + 1 };
    case "RESUME":
      return { ...s, paused: false };
    case "END_DAY": {
      // 回合進行中結束：把目前得分記成「stopped」
      const rounds = s.phase === "perform" ? [...s.rounds, record(s, "stopped")] : s.rounds;
      return { ...s, phase: "summary", paused: false, stoppedToday: true, rounds };
    }
  }
}

/** 同一天按「不舒服」達到上限，就不再給「繼續」 */
export const shouldRestToday = (dailyPresses: number) => dailyPresses >= MAX_DISCOMFORT_PRESSES_PER_DAY;

/** 雙方各自的總分 */
export function totals(rounds: RoundRecord[]) {
  let me = 0;
  let partner = 0;
  for (const r of rounds) {
    // 出題者判斷、對方做動作：做動作的人得分
    if (r.pickerIsMe) partner += r.score;
    else me += r.score;
  }
  return { me, partner };
}
