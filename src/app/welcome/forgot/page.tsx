import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";

/** 忘記密碼：沒有 Email、手機可以驗證，所以目前沒辦法找回 */
export default function ForgotPage() {
  return (
    <PageShell>
      <PageTitle title="忘記密碼了" subtitle="先別擔心，我們來看看怎麼辦。" />
      <Card tone="warn">
        <p className="mb-2 text-[28px] font-bold">目前沒有辦法找回密碼</p>
        <p className="text-[24px]">
          因為我們不收 Email 和電話，沒辦法確認是不是您本人。只能重新註冊一個新的，好友和分數要重新開始。
        </p>
      </Card>
      <Card>
        <p className="text-[24px]">小提醒：新的密碼請抄在家裡看得到的地方，例如貼在平板旁邊。</p>
      </Card>
      <div className="flex flex-col gap-4">
        <BigButton href="/welcome/login" size="main" fullWidth>
          我再想想，回去登入
        </BigButton>
        <BigButton href="/welcome/new" variant="secondary" fullWidth>
          重新註冊
        </BigButton>
      </div>
    </PageShell>
  );
}
