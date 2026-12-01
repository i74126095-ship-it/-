import { describe, expect, it } from "vitest";
import {
  type GameState,
  initGame,
  reduce,
  totals,
  TOTAL_ROUNDS,
  GREET_SECONDS,
} from "./gameMachine";

const run = (s: GameState, ...actions: Parameters<typeof reduce>[1][]) => actions.reduce(reduce, s);
const toPerform = (target = 3, firstMe = true) =>
  run(initGame(firstMe), { type: "NEXT" }, { type: "PICK", moveId: "arms_up", target }, ...Array(3).fill({ type: "TICK" }));

describe("遊戲流程", () => {
  it("打招呼 10 秒後進入選題", () => {
    let s = initGame(true);
    for (let i = 0; i < GREET_SECONDS; i++) s = reduce(s, { type: "TICK" });
    expect(s.phase).toBe("pick");
  });

  it("選題後倒數 3 秒進入做動作", () => {
    const s = toPerform();
    expect(s.phase).toBe("perform");
    expect(s.secondsLeft).toBe(120);
  });

  it("做到了 +1：得分並換下一下", () => {
    const s = run(toPerform(), { type: "PLUS" });
    expect(s.score).toBe(1);
    expect(s.rep).toBe(1);
    expect(s.chances).toBe(3);
  });

  it("每一下有 3 次機會：再試一次用掉一次，最後一次只能跳過", () => {
    let s = run(toPerform(), { type: "RETRY", hint: "a" });
    expect(s.chances).toBe(2);
    expect(s.hint).toBe("a");
    s = run(s, { type: "RETRY", hint: "b" });
    expect(s.chances).toBe(1);
    // 沒有機會了：再試一次無效
    expect(run(s, { type: "RETRY", hint: "c" }).chances).toBe(1);
    // 跳過：不給分，換下一下，機會重置
    s = run(s, { type: "SKIP_REP" });
    expect(s.score).toBe(0);
    expect(s.skipped).toBe(1);
    expect(s.rep).toBe(1);
    expect(s.chances).toBe(3);
  });

  it("還有機會時不能跳過", () => {
    const s = run(toPerform(), { type: "SKIP_REP" });
    expect(s.skipped).toBe(0);
    expect(s.rep).toBe(0);
  });

  it("每一下都結束（做到或跳過）就結束回合，最高分 = 指定次數", () => {
    let s = toPerform(3);
    s = run(s, { type: "PLUS" }, { type: "PLUS" }, { type: "PLUS" });
    expect(s.phase).toBe("roundEnd");
    expect(s.rounds[0]).toMatchObject({ score: 3, skipped: 0, endReason: "completed" });
  });

  it("跳過也算結束一下：2 分 + 1 跳過 = 3 下", () => {
    let s = toPerform(3);
    s = run(s, { type: "PLUS" }, { type: "RETRY", hint: "x" }, { type: "RETRY", hint: "x" }, { type: "SKIP_REP" }, { type: "PLUS" });
    expect(s.rounds[0]).toMatchObject({ score: 2, skipped: 1, endReason: "completed" });
  });

  it("滿 2 分鐘結束（timeout）", () => {
    let s = toPerform(10);
    for (let i = 0; i < 120; i++) s = reduce(s, { type: "TICK" });
    expect(s.phase).toBe("roundEnd");
    expect(s.rounds[0].endReason).toBe("timeout");
  });

  it("做動作方按我做完了（done_early）", () => {
    const s = run(toPerform(10), { type: "PLUS" }, { type: "DONE_EARLY" });
    expect(s.rounds[0]).toMatchObject({ score: 1, endReason: "done_early" });
  });

  it("不舒服：暫停，計時不走、不能給分；繼續後恢復", () => {
    let s = run(toPerform(5), { type: "DISCOMFORT" });
    expect(s.paused).toBe(true);
    const left = s.secondsLeft;
    s = run(s, { type: "TICK" }, { type: "TICK" }, { type: "PLUS" });
    expect(s.secondsLeft).toBe(left);
    expect(s.score).toBe(0);
    s = run(s, { type: "RESUME" }, { type: "PLUS" });
    expect(s.score).toBe(1);
  });

  it("回合進行中結束今天的運動：記成 stopped 並結算", () => {
    const s = run(toPerform(10), { type: "PLUS" }, { type: "DISCOMFORT" }, { type: "END_DAY" });
    expect(s.phase).toBe("summary");
    expect(s.rounds[0]).toMatchObject({ score: 1, endReason: "stopped" });
  });
});

describe("六回合與角色交換", () => {
  it("交換角色、共 6 回合後結算；雙方各出題 3 次、得分分開計", () => {
    let s = initGame(true); // 我先出題
    s = reduce(s, { type: "NEXT" });
    const pickers: boolean[] = [];
    for (let r = 1; r <= TOTAL_ROUNDS; r++) {
      expect(s.phase).toBe("pick");
      expect(s.roundNo).toBe(r);
      pickers.push(s.pickerIsMe);
      s = run(s, { type: "PICK", moveId: "arms_up", target: 2 }, { type: "TICK" }, { type: "TICK" }, { type: "TICK" });
      s = run(s, { type: "PLUS" }, { type: "PLUS" }); // 每回合 2 分給做動作的人
      s = run(s, { type: "NEXT" }, { type: "NEXT" }); // 結算 → 休息 → 下一回合
    }
    expect(s.phase).toBe("summary");
    expect(pickers).toEqual([true, false, true, false, true, false]);
    expect(totals(s.rounds)).toEqual({ me: 6, partner: 6 });
  });

  it("對方先出題時角色相反", () => {
    const s = reduce(initGame(false), { type: "NEXT" });
    expect(s.pickerIsMe).toBe(false);
  });
});
