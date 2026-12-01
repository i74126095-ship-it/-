"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { MyCode } from "@/components/friends/MyCode";
import { ShareInvite } from "@/components/friends/ShareInvite";
import { BigButton } from "@/components/ui/BigButton";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { useProfile } from "@/lib/useProfile";

/** 我的好友碼（之後隨時可以再看） */
export default function MyCodePage() {
  const state = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
  }, [state.status, router]);

  if (state.status !== "ready") return <Loading />;
  return (
    <PageShell>
      <PageTitle title="我的好友碼" />
      <MyCode profile={state.profile} />
      <ShareInvite profile={state.profile} />
      <BigButton href="/pair" variant="secondary" fullWidth>
        我要在另一台裝置使用
      </BigButton>
      <BigButton href="/" size="main" fullWidth>
        回首頁
      </BigButton>
    </PageShell>
  );
}
