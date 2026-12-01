"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { DEMO_WEEK } from "@/data/demo";
import { app } from "@/lib/appState";
import { useProfile } from "@/lib/useProfile";

type Mode = "total" | "progress";

/** 排行榜：自己 + 好友，本週總分 / 比上週進步 */
export default function RankingPage() {
  const state = useProfile();
  const router = useRouter();
  const s = app.use();
  const [mode, setMode] = useState<Mode>("total");

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
  }, [state.status, router]);

  if (state.status !== "ready") return <Loading />;

  const rows = [
    ...DEMO_WEEK.map((r) => ({ ...r, me: false })),
    { nickname: state.profile.nickname, thisWeek: s.weekScore, lastWeek: s.lastWeekScore, me: true },
  ]
    .map((r) => ({ ...r, value: mode === "total" ? r.thisWeek : r.thisWeek - r.lastWeek }))
    .sort((a, b) => b.value - a.value);

  return (
    <PageShell demo backHref="/">
      <PageTitle
        title="排行榜"
        subtitle={mode === "total" ? "本週總分（週一到週日）" : "比上週進步多少分"}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" role="tablist">
        <BigButton variant={mode === "total" ? "primary" : "secondary"} fullWidth onClick={() => setMode("total")}>
          本週總分
        </BigButton>
        <BigButton variant={mode === "progress" ? "primary" : "secondary"} fullWidth onClick={() => setMode("progress")}>
          比上週進步
        </BigButton>
      </div>
      <ol className="flex flex-col gap-3">
        {rows.map((r, i) => (
          <li
            key={r.nickname}
            className={`flex items-center justify-between gap-4 rounded-2xl border-[3px] px-5 py-4 text-[28px] ${
              r.me ? "border-primary bg-primary text-white" : "border-line bg-card"
            }`}
          >
            <span className="font-bold">
              第 {i + 1} 名　{r.nickname}
              {r.me ? "（我）" : ""}
            </span>
            <span className="font-bold">
              {mode === "progress" && r.value > 0 ? "＋" : ""}
              {r.value} 分
            </span>
          </li>
        ))}
      </ol>
      {mode === "progress" && <p className="text-[24px] text-muted">進步的分數 = 本週總分 − 上週總分。退步也沒關係，慢慢來。</p>}
    </PageShell>
  );
}
