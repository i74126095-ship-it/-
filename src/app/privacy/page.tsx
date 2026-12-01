import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";

/** 隱私說明 */
export default function PrivacyPage() {
  return (
    <PageShell backHref="/">
      <PageTitle title="隱私說明" subtitle="我們怎麼對待您的資料" />
      <Card tone="primary">
        <p className="mb-2 text-[32px] font-bold">鏡頭</p>
        <ul className="list-disc space-y-1 pl-8 text-[28px]">
          <li className="font-bold">不錄影，也不儲存任何影像。</li>
          <li>鏡頭只在運動的時候打開，只有您和這位朋友看得到彼此。</li>
        </ul>
      </Card>
      <Card>
        <p className="mb-2 text-[32px] font-bold">我們會記下的資料</p>
        <ul className="list-disc space-y-1 pl-8 text-[24px]">
          <li>暱稱和好友碼，讓朋友找得到您。</li>
          <li>好友名單。</li>
          <li>每場運動的得分，用來算排行榜和連續天數。</li>
          <li>每天一筆「身體狀況」，用來決定今天能做哪些動作。</li>
        </ul>
      </Card>
      <Card>
        <p className="mb-2 text-[32px] font-bold">不會做的事</p>
        <ul className="list-disc space-y-1 pl-8 text-[24px]">
          <li>不需要 Email、電話，也不用設密碼。</li>
          <li>您的資料只有您自己和好友看得到（好友只看得到暱稱和分數）。</li>
        </ul>
      </Card>
      <Card tone="warn">
        <p className="text-[24px]">
          我們不收 Email 和電話。想換手機或平板，要在原本的裝置按按鈕產生臨時密碼。如果原本的裝置壞了或資料被清掉，沒辦法找回，只能重新註冊，好友和分數要重新開始。
        </p>
      </Card>
      <BigButton href="/" size="main" fullWidth>
        我知道了
      </BigButton>
    </PageShell>
  );
}
