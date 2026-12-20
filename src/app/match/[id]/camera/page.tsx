"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { useCamera } from "@/lib/useCamera";

const STEPS = [
  { who: "iPad、iPhone（Safari）", how: "點網址列左邊的「aA」→「網站設定」→「相機」→ 選「允許」。" },
  { who: "Android 手機、平板（Chrome）", how: "點網址列左邊的小圖示 →「權限」→「相機」→ 選「允許」。" },
  { who: "電腦（Chrome、Edge）", how: "點網址列左邊的小圖示 →「相機」→ 選「允許」。" },
];

/** 鏡頭權限說明；被拒絕時顯示開啟教學 */
export default function CameraPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const cam = useCamera();
  const [tried, setTried] = useState(false);

  const open = async () => {
    setTried(true);
    const ok = await cam.start();
    if (ok) {
      // 只是確認可以開，馬上關掉；下一步擺位確認會再開
      cam.stop();
      router.push(`/match/${id}/position`);
    }
  };

  return (
    <PageShell demo={id === "demo"}>
      <PageTitle title="要打開鏡頭囉" subtitle="朋友要看到您，才能幫您看動作對不對。" />
      <Card tone="primary">
        <ul className="list-disc space-y-2 pl-8 text-[28px]">
          <li>鏡頭和麥克風只在運動的時候打開，這樣才能互相看到、說話。</li>
          <li className="font-bold">不錄影，也不儲存任何影像。</li>
          <li>只有您和這位朋友看得到彼此。</li>
        </ul>
      </Card>

      {cam.status === "denied" && (
        <Card tone="warn">
          <p className="mb-3 text-[28px] font-bold">鏡頭被擋住了，請照下面的步驟打開：</p>
          <ul className="flex flex-col gap-3 text-[24px]">
            {STEPS.map((s) => (
              <li key={s.who}>
                <span className="font-bold">{s.who}：</span>
                {s.how}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {cam.status === "unsupported" && (
        <Card tone="warn">
          <p className="text-[28px] font-bold">這個瀏覽器不能開鏡頭</p>
          <p className="text-[24px]">請改用比較新的 Safari（蘋果）或 Chrome（安卓、電腦）。</p>
        </Card>
      )}
      {cam.status === "error" && (
        <Card tone="warn">
          <p className="text-[28px] font-bold">找不到鏡頭</p>
          <p className="text-[24px]">請確認鏡頭沒有被別的程式使用，然後再試一次。</p>
        </Card>
      )}

      <BigButton size="main" fullWidth disabled={cam.status === "asking"} onClick={open}>
        {cam.status === "asking" ? "請按「允許」…" : tried ? "我設定好了，再試一次" : "開啟鏡頭"}
      </BigButton>
      <BigButton href="/" variant="secondary" fullWidth>
        先不要，回首頁
      </BigButton>
    </PageShell>
  );
}
