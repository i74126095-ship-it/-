import type { ReactNode } from "react";
import { BigButton } from "@/components/ui/BigButton";

/** 所有頁面共用的外框：置中、左右留白、區塊之間固定間距 */
export function PageShell({
  children,
  demo = false,
  backHref,
  wide = false,
  compact = false,
}: {
  children: ReactNode;
  /** 顯示「示範資料」提示 */
  demo?: boolean;
  /** 有給就在最上面放「回上一頁」大按鈕 */
  backHref?: string;
  wide?: boolean;
  /** 內容比較多的頁面（例如數字鍵盤）：間距縮小，讓主要按鈕不用捲動就看得到 */
  compact?: boolean;
}) {
  return (
    <main className={`mx-auto flex w-full flex-col px-6 ${compact ? "gap-5 py-5" : "gap-8 py-10"} ${wide ? "max-w-6xl" : "max-w-3xl"}`}>
      {demo && (
        <p className="rounded-2xl border-[3px] border-accent bg-card px-5 py-3 text-[24px] font-bold text-accent">
          示範版：好友、配對和對方畫面目前都是示範資料。
        </p>
      )}
      {backHref && (
        <div>
          <BigButton href={backHref} variant="secondary">
            ← 回首頁
          </BigButton>
        </div>
      )}
      {children}
    </main>
  );
}
