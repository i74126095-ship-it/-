"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ConfigMissing } from "@/components/ConfigMissing";
import { BigButton } from "@/components/ui/BigButton";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { StatusTag } from "@/components/ui/StatusTag";
import { useProfile } from "@/lib/useProfile";

/** 首頁（階段 1 先放暱稱與好友碼；好友列表在階段 2 加入） */
export default function HomePage() {
  const state = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
  }, [state.status, router]);

  if (state.status === "no-config") return <ConfigMissing />;
  if (state.status === "error") {
    return (
      <PageShell>
        <PageTitle title="連不上網站" subtitle={state.message} />
        <BigButton onClick={state.reload}>再試一次</BigButton>
      </PageShell>
    );
  }
  if (state.status !== "ready") {
    return (
      <PageShell>
        <p className="text-[28px]">載入中，請稍等…</p>
      </PageShell>
    );
  }

  const { profile } = state;
  return (
    <PageShell>
      <PageTitle title={`${profile.nickname}，您好`} subtitle="歡迎回來。" />
      <div className="flex items-center gap-4">
        <StatusTag status="online" />
        <span className="text-[24px] text-muted">好友碼 {profile.friend_code}</span>
      </div>
      <BigButton href="/me" size="main" fullWidth>
        我的好友碼
      </BigButton>
      <p className="text-[24px] text-muted">
        好友列表和配對功能會在下一個階段加入。
      </p>
    </PageShell>
  );
}
