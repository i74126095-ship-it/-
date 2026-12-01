"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ConfigMissing } from "@/components/ConfigMissing";
import { MyCode } from "@/components/friends/MyCode";
import { BigButton } from "@/components/ui/BigButton";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { useProfile } from "@/lib/useProfile";

/** 第一次使用：顯示我的好友碼 */
export default function WelcomeCodePage() {
  const state = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
  }, [state.status, router]);

  if (state.status === "no-config") return <ConfigMissing />;
  if (state.status !== "ready") {
    return (
      <PageShell>
        <p className="text-[28px]">載入中，請稍等…</p>
      </PageShell>
    );
  }
  return (
    <PageShell>
      <PageTitle title="建立好了" subtitle="這是您專屬的好友碼。" />
      <MyCode profile={state.profile} />
      <BigButton href="/" size="main" fullWidth>
        好了，進首頁
      </BigButton>
    </PageShell>
  );
}
