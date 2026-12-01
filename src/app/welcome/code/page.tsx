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
        <p className="mb-1 text-[28px] font-bold">以後想換手機或平板</p>
        <p className="text-[24px]">
          請先在這台按「我要在另一台裝置使用」，會有一組臨時密碼，到新裝置輸入就好。請不要把這台的資料清掉。
        </p>
      </Card>
      <BigButton href="/check" size="main" fullWidth>
        好了，進首頁
      </BigButton>
    </PageShell>
  );
}
