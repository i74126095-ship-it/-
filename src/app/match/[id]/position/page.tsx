"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PositionGuide } from "@/components/match/PositionGuide";
import { BigButton } from "@/components/ui/BigButton";
import { CameraView } from "@/components/ui/CameraView";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { app } from "@/lib/appState";
import { useCamera } from "@/lib/useCamera";

/** 擺位確認：鏡頭預覽 + 引導框，由使用者自己確認站好了 */
export default function PositionPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const cam = useCamera();
  const level = (app.use().level || 1) as 1 | 2 | 3;
  const checks =
    level === 1
      ? ["頭、肩膀和膝蓋都在框裡"]
      : ["全身都在框裡", "椅子在身邊，手扶得到椅背"];
  const [done, setDone] = useState<boolean[]>([]);

  useEffect(() => {
    void cam.start();
    // 只在進入畫面時開鏡頭
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const all = checks.every((_, i) => done[i]);
  return (
    <PageShell demo={id === "demo"} wide>
      <PageTitle
        title="請站到框裡"
        subtitle={level === 1 ? "坐在椅子上，讓朋友看到您的上半身和膝蓋。" : "站在椅子旁邊，手扶著椅背，讓朋友看到您的全身。"}
      />
      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-[3px] border-line bg-black">
          {cam.status === "on" ? (
            <>
              <CameraView stream={cam.stream} className="h-full w-full" />
              <PositionGuide level={level} />
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-white">
              <p className="text-[28px]">
                {cam.status === "asking" || cam.status === "idle" ? "正在開鏡頭…" : "鏡頭沒有打開"}
              </p>
              {(cam.status === "denied" || cam.status === "error" || cam.status === "unsupported") && (
                <BigButton href={`/match/${id}/camera`} variant="secondary">
                  回去設定鏡頭
                </BigButton>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <p className="mb-3 text-[28px] font-bold">站好後，一項一項點一下：</p>
            <div className="flex flex-col gap-3">
              {checks.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={Boolean(done[i])}
                  onClick={() => setDone((d) => Object.assign([...d], { [i]: !d[i] }))}
                  className={`min-h-[64px] rounded-2xl border-[3px] px-5 text-left text-[24px] font-bold ${
                    done[i] ? "border-primary bg-primary text-white" : "border-line bg-card"
                  }`}
                >
                  {done[i] ? "✓ " : "○ "}
                  {c}{done[i] ? "（已確認）" : ""}
                </button>
              ))}
            </div>
          </Card>
          <BigButton size="main" fullWidth disabled={!all} onClick={() => router.push(`/match/${id}`)}>
            我站好了
          </BigButton>
          {!all && <p className="text-[24px] text-muted">每一項都確認後，才能按「我站好了」。</p>}
          <BigButton variant="secondary" fullWidth onClick={() => setDone([])}>
            重新調整
          </BigButton>
          <p className="text-[24px] text-muted">鏡頭畫面只在您自己的螢幕上，不錄影、不儲存。</p>
        </div>
      </div>
    </PageShell>
  );
}
