import type { PresenceStatus } from "@/types";

const TAG: Record<PresenceStatus, { label: string; color: string }> = {
  online: { label: "● 在線", color: "text-primary border-primary" },
  in_match: { label: "● 運動中", color: "text-accent border-accent" },
  resting: { label: "● 休息中", color: "text-friend border-friend" },
  offline: { label: "● 離線", color: "text-muted border-muted" },
};

/** 狀態標籤：一律「圓點 + 文字」，不只靠顏色區分 */
export function StatusTag({ status }: { status: PresenceStatus }) {
  const { label, color } = TAG[status];
  return (
    <span
      className={`inline-flex min-h-[40px] items-center rounded-full border-2 bg-card px-4 text-[24px] font-bold ${color}`}
    >
      {label}
    </span>
  );
}
