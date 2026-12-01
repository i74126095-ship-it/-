import type { ReactNode } from "react";

/** 內容卡片：白底、粗邊框。tone 用來強調（例如「自己那一列」）。 */
export function Card({
  children,
  tone = "plain",
  className = "",
}: {
  children: ReactNode;
  tone?: "plain" | "primary" | "warn";
  className?: string;
}) {
  const border = { plain: "border-line", primary: "border-primary", warn: "border-accent" }[tone];
  return (
    <section className={`rounded-3xl border-[3px] bg-card p-6 ${border} ${className}`}>{children}</section>
  );
}
