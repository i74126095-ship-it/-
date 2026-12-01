"use client";

import { useState } from "react";
import { ResetTime } from "@/components/ResetTime";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { BADGES, DEMO_FRIENDS } from "@/data/demo";
import { getMove } from "@/data/moves";
import { ui } from "@/lib/appState";
import { clearMatchResult, readMatchResult } from "@/lib/finishMatch";
import { totals } from "@/lib/gameMachine";
import { useMounted } from "@/lib/useMounted";

const END_TEXT = { completed: "做完", timeout: "時間到", done_early: "提前做完", stopped: "中途結束" } as const;

/** 本場結算：雙方得分、新徽章（紀錄在離開房間時已經更新） */
export default function SummaryPage() {
  const mounted = useMounted();
  if (!mounted) return <Loading />;
  return <Summary />;
}

function Summary() {
  const [result] = useState(readMatchResult);
  if (!result) {
    return (
      <PageShell>
        <PageTitle title="沒有找到這一場的紀錄" />
        <BigButton href="/" size="main" fullWidth>
          回首頁
        </BigButton>
      </PageShell>
    );
  }

  const t = totals(result.rounds);
  const friend = DEMO_FRIENDS.find((f) => f.nickname === result.partner);
  return (
    <PageShell demo>
      <PageTitle
        title={result.stopped ? "今天先到這裡" : "這一場結束了"}
        subtitle={result.stopped ? "身體最重要，辛苦了。" : "您做得很棒！"}
      />
      {result.stopped && (
        <Card tone="warn">
          <p className="text-[28px] font-bold">今天先休息</p>
          <p className="text-[24px]">
            要到 <ResetTime /> 才能再連線。
          </p>
        </Card>
      )}
      <Card tone="primary">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <p className="text-[24px] text-muted">我</p>
            <p className="text-[72px] font-bold leading-none text-primary">{t.me}</p>
            <p className="text-[24px]">分</p>
          </div>
          <div>
            <p className="text-[24px] text-muted">{result.partner}</p>
            <p className="text-[72px] font-bold leading-none text-friend">{t.partner}</p>
            <p className="text-[24px]">分</p>
          </div>
        </div>
      </Card>

      {result.newBadges.length > 0 && (
        <Card tone="warn">
          <p className="mb-2 text-[32px] font-bold text-accent">得到新徽章！</p>
          <ul className="flex flex-col gap-2">
            {result.newBadges.map((b) => (
              <li key={b} className="text-[28px] font-bold">
                ★ {BADGES[b]?.name ?? b}
                <span className="ml-3 text-[24px] font-normal text-muted">{BADGES[b]?.hint}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {result.rounds.length > 0 && (
        <Card>
          <p className="mb-3 text-[28px] font-bold">每一回合</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[24px]">
              <thead>
                <tr className="border-b-2 border-line text-muted">
                  <th className="py-2">回合</th>
                  <th>誰做動作</th>
                  <th>動作</th>
                  <th>得分</th>
                  <th>結果</th>
                </tr>
              </thead>
              <tbody>
                {result.rounds.map((r) => (
                  <tr key={r.roundNo} className="border-b border-line">
                    <td className="py-2">{r.roundNo}</td>
                    <td>{r.pickerIsMe ? result.partner : "我"}</td>
                    <td>{getMove(r.moveId)?.name}</td>
                    <td>
                      {r.score} / {r.target}
                      {r.skipped > 0 ? `（跳過 ${r.skipped}）` : ""}
                    </td>
                    <td>{END_TEXT[r.endReason]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="flex flex-col gap-4">
        <BigButton
          size="main"
          fullWidth
          onClick={() => {
            clearMatchResult();
            ui.set({ gate: friend ? { kind: "direct", friend } : { kind: "random" } });
          }}
        >
          再玩一場
        </BigButton>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <BigButton href="/" variant="secondary" fullWidth>
            回首頁
          </BigButton>
          <BigButton href="/ranking" variant="secondary" fullWidth>
            看排行榜
          </BigButton>
        </div>
        <p className="text-[24px] text-muted">兩場之間要休息 5 分鐘，每天最多 2 場。</p>
      </div>
    </PageShell>
  );
}
