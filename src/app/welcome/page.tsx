"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { useProfile } from "@/lib/useProfile";

/** 開始畫面：第一次來，還是已經在別的手機、平板用過了 */
export default function WelcomePage() {
  const state = useProfile();
  const router = useRouter();

  // 已經有身分的人不用再選
  useEffect(() => {
    if (state.status === "ready") router.replace("/");
  }, [state.status, router]);

  return (
    <PageShell>
      <PageTitle title="歡迎來運動" subtitle="請選一個：" />
      <div className="flex flex-col gap-6">
        <BigButton href="/welcome/new" size="main" fullWidth>
          我是第一次來
        </BigButton>
        <BigButton href="/welcome/login" size="main" variant="secondary" fullWidth>
          我已經在別的裝置用過了
        </BigButton>
        <p className="text-[24px] text-muted">想換到新的手機或平板，請選第二個，再照畫面輸入「臨時密碼」。</p>
      </div>
    </PageShell>
  );
}
