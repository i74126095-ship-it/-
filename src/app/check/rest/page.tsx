"use client";

import { ResetTime } from "@/components/ResetTime";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";

/** 今天先休息：不能配對，提醒告訴家人 */
export default function RestPage() {
  return (
    <PageShell>
      <PageTitle title="今天先休息" subtitle="身體最重要，今天不用勉強運動。" />
      <Card tone="warn">
        <p className="text-[32px] font-bold">請告訴家人</p>
        <p className="text-[28px]">請跟家人說您今天身體不太舒服。如果一直不舒服，請找家人陪您去看醫生。</p>
        <p className="mt-2 text-[28px]">
          要到 <ResetTime /> 才能再連線。
        </p>
      </Card>
      <Card>
        <p className="mb-2 text-[28px] font-bold">今天還可以做的事</p>
        <ul className="list-disc space-y-1 pl-8 text-[24px]">
          <li>看看好友在不在線上</li>
          <li>看排行榜，幫朋友加油</li>
          <li>加新的好友</li>
        </ul>
      </Card>
      <BigButton href="/" size="main" fullWidth>
        回首頁
      </BigButton>
    </PageShell>
  );
}
