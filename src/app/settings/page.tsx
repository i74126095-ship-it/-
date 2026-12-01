"use client";

import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { app } from "@/lib/appState";
import { useProfile } from "@/lib/useProfile";
import { play, unlockSound } from "@/lib/sound";

/** 設定：提示音開關與測試 */
export default function SettingsPage() {
  const { soundOn } = app.use();
  const profile = useProfile();
  return (
    <PageShell backHref="/">
      <PageTitle title="設定" />
      <Card>
        <p className="text-[32px] font-bold">提示音</p>
        <p className="mb-4 text-[24px]">收到邀請、輪到您、得分、回合結束時會響一聲。目前：<span className="font-bold">{soundOn ? "開" : "關"}</span></p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <BigButton
            variant={soundOn ? "secondary" : "primary"}
            fullWidth
            onClick={() => {
              unlockSound();
              app.set({ soundOn: !soundOn });
            }}
          >
            {soundOn ? "關掉提示音" : "打開提示音"}
          </BigButton>
          <BigButton
            variant="friend"
            fullWidth
            onClick={() => {
              unlockSound();
              play("test", true);
            }}
          >
            測試聲音
          </BigButton>
        </div>
        <p className="mt-3 text-[24px] text-muted">按「測試聲音」聽得到，之後收到邀請時才會響。</p>
      </Card>
      {profile.status === "ready" && (
        <Card>
          <p className="text-[32px] font-bold">我的登入資料</p>
          <p className="text-[24px]">
            暱稱：<span className="font-bold">{profile.profile.nickname}</span>
          </p>
          <p className="text-[24px]">
            好友碼：<span className="font-bold">{profile.profile.friend_code}</span>
          </p>
          <p className="mt-2 text-[24px] text-muted">不用密碼。想換手機或平板時，在這台按下面的按鈕，產生臨時密碼。</p>
          <div className="mt-3">
            <BigButton href="/pair" variant="secondary" fullWidth>
              我要在另一台裝置使用
            </BigButton>
          </div>
        </Card>
      )}
      <BigButton href="/privacy" variant="secondary" fullWidth>
        隱私說明
      </BigButton>
    </PageShell>
  );
}
