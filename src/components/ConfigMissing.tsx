import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";

/** 還沒設定 Supabase 時顯示（給架設網站的人看） */
export function ConfigMissing() {
  return (
    <PageShell>
      <PageTitle title="網站還沒接上資料庫" subtitle="請先完成設定，再重新整理這個頁面。" />
      <ol className="list-decimal space-y-3 pl-8 text-[24px]">
        <li>把 .env.example 複製成 .env.local。</li>
        <li>填入 NEXT_PUBLIC_SUPABASE_URL 和 NEXT_PUBLIC_SUPABASE_ANON_KEY。</li>
        <li>重新啟動：關掉 npm run dev，再執行一次。</li>
      </ol>
      <p className="text-[24px] text-muted">詳細步驟請看 supabase/README.md。</p>
    </PageShell>
  );
}
