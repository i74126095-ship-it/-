"use client";

import { useState } from "react";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { LEVEL_NAME, MOVES, type Level, type Move } from "@/data/moves";
import { REPS_RANGE } from "@/lib/limits";
import { MovePicture } from "./MovePicture";

/** 這個動作的次數範圍（計時類 1～5；等級 1 為 3～20；站姿 3～12） */
export function repsRange(move: Move): readonly [number, number] {
  if (move.timed) return REPS_RANGE.timed;
  return move.level === 1 ? REPS_RANGE.level1 : REPS_RANGE.level2;
}

/** 出題：等級分頁、動作卡、次數加減。只能選對方今日等級以內的動作。 */
export function MovePicker({
  maxLevel,
  partnerName,
  onPick,
}: {
  maxLevel: Level;
  partnerName: string;
  onPick: (moveId: string, target: number) => void;
}) {
  const [tab, setTab] = useState<Level>(1);
  const [moveId, setMoveId] = useState<string | null>(null);
  const [target, setTarget] = useState(10);
  const move = MOVES.find((m) => m.id === moveId) ?? null;
  const levels = ([1, 2, 3] as Level[]).filter((l) => l <= maxLevel);

  const choose = (m: Move) => {
    setMoveId(m.id);
    const [lo, hi] = repsRange(m);
    setTarget(m.timed ? 3 : Math.min(Math.max(10, lo), hi));
  };
  const [lo, hi] = move ? repsRange(move) : [3, 20];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[28px] font-bold">幫 {partnerName} 選一個動作</p>
      <div className="flex flex-wrap gap-3" role="tablist" aria-label="動作等級">
        {levels.map((l) => (
          <BigButton key={l} variant={tab === l ? "primary" : "secondary"} onClick={() => setTab(l)}>
            {LEVEL_NAME[l]}
          </BigButton>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {MOVES.filter((m) => m.level === tab).map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === moveId}
              onClick={() => choose(m)}
              className={`min-h-[88px] rounded-2xl border-[3px] px-4 text-[24px] font-bold ${
                m.id === moveId ? "border-primary bg-primary text-white" : "border-line bg-card"
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
        <Card tone={move ? "primary" : "plain"}>
          {move ? (
            <div className="flex flex-col gap-4">
              <div className="flex gap-4">
                <MovePicture move={move} size={120} />
                <div>
                  <p className="text-[32px] font-bold">{move.name}</p>
                  <p className="text-[24px]">{move.demoText}</p>
                </div>
              </div>
              <p className="text-[24px]">
                <span className="font-bold">給分標準：</span>
                {move.rule}
              </p>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[28px] font-bold">{move.timed ? "要撐幾次" : "做幾下"}</span>
                <div className="flex items-center gap-3">
                  <BigButton disabled={target <= lo} variant="secondary" onClick={() => setTarget((t) => Math.max(lo, t - 1))}>
                    −
                  </BigButton>
                  <span className="min-w-[72px] text-center text-[40px] font-bold" aria-live="polite">
                    {target}
                  </span>
                  <BigButton disabled={target >= hi} variant="secondary" onClick={() => setTarget((t) => Math.min(hi, t + 1))}>
                    ＋
                  </BigButton>
                </div>
              </div>
              <p className="text-[24px] text-muted">
                可以選 {lo}～{hi} {move.timed ? "次，每次撐 10 秒" : "下"}
              </p>
            </div>
          ) : (
            <p className="text-[24px] text-muted">先點左邊的動作，這裡會看到怎麼做。</p>
          )}
        </Card>
      </div>
      <BigButton size="main" fullWidth disabled={!move} onClick={() => move && onPick(move.id, target)}>
        出題
      </BigButton>
    </div>
  );
}
