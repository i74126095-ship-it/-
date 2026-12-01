import type { ReactNode } from "react";

/** 所有頁面共用的外框：置中、左右留白、區塊之間固定間距 */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-10">
      {children}
    </main>
  );
}
