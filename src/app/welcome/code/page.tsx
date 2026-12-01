"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { MyCode } from "@/components/friends/MyCode";
import { Card } from "@/components/ui/Card";
import { BigButton } from "@/components/ui/BigButton";
import { Loading } from "@/components/ui/Loading";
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

  if (state.status !== "ready") return <Loading />;
  return (
    <PageShell>
      <PageTitle title="建立好了" subtitle="這是您專屬的好友碼。" />
      <MyCode profile={state.profile} />
      <Card tone="warn">
        <p className="mb-1 text-[28px] font-bold">請抄下來</p>
        <p className="text-[24px]">
          好友碼 <span className="font-bold">{state.profile.friend_code}</span>，加上剛才設的 6 位數密碼。
          換手機或平板時，要用這兩個才能登入。
        </p>
      </Card>
      <BigButton href="/check" size="main" fullWidth>
        好了，進首頁
      </BigButton>
    </PageShell>
  );
}
