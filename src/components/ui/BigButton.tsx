import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "accent" | "friend" | "danger";

type Props = {
  children: ReactNode;
  variant?: Variant;
  /** main = 主要動作（88px 以上），normal = 次要動作（64px 以上） */
  size?: "main" | "normal";
  fullWidth?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  /** 有給 href 就會變成連結（外觀相同） */
  href?: string;
};

const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-white border-primary",
  secondary: "bg-card text-primary border-primary",
  accent: "bg-accent text-white border-accent",
  friend: "bg-friend text-white border-friend",
  danger: "bg-danger text-white border-danger",
};

/** 大按鈕：次要 ≥ 64px 高，主要 ≥ 88px 高，字 28px 以上 */
export function BigButton({
  children,
  variant = "primary",
  size = "normal",
  fullWidth = false,
  disabled = false,
  type = "button",
  onClick,
  href,
}: Props) {
  const cls = [
    "inline-flex items-center justify-center rounded-2xl border-[3px] px-8 font-bold",
    "select-none text-center",
    size === "main" ? "min-h-[88px] text-[32px]" : "min-h-[64px] text-[28px]",
    fullWidth ? "w-full" : "",
    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer active:opacity-80",
    VARIANT[variant],
  ].join(" ");

  if (href && !disabled) {
    return (
      <Link href={href} className={cls} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}
