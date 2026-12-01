import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";

/** 沒有原本的裝置了：沒有 Email、手機可以驗證，所以目前沒辦法找回 */
export default function ForgotPage() {
  return (
    <PageShell>
      <PageTitle title="沒有原本的裝置了" subtitle="先別擔心，我們來看看怎麼辦。" />
      <Card tone="warn">
        <p className="mb-2 text-[28px] font-bold">目前沒有辦法找回</p>
        <p className="text-[24px]">
          臨時密碼只能從原本的裝置產生。如果原本的手機或平板壞了、不見了，或資料被清掉，我們沒辦法確認是不是您本人。
          只能重新註冊一個新的，好友和分數要重新開始。
        </p>
      </Card>
      <Card>
        <p className="text-[24px]">小提醒：以後要換新的手機或平板，請先在舊的上面按「我要在另一台裝置使用」，再把舊的收好。</p>
      </Card>
      <div className="flex flex-col gap-4">
        <BigButton href="/welcome/login" size="main" fullWidth>
          我再找找，回去輸入
        </BigButton>
        <BigButton href="/welcome/new" variant="secondary" fullWidth>
          重新註冊
        </BigButton>
      </div>
    </PageShell>
  );
}
