import { LEVEL_NAME, type Move } from "@/data/moves";

/** 動作示範圖。還沒有圖時顯示佔位圖（之後把圖放進 public/images/moves/ 並填入 demoImage）。 */
export function MovePicture({ move, size = 160 }: { move: Move; size?: number }) {
  if (move.demoImage) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={move.demoImage} alt={`${move.name}的示範圖`} width={size} height={size} className="rounded-2xl" />;
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-[3px] border-dashed border-line bg-bg p-3 text-center"
      role="img"
      aria-label={`${move.name}的示範圖（待補）`}
    >
      <span className="text-[24px] font-bold text-primary">{LEVEL_NAME[move.level]}</span>
      <span className="text-[24px] text-muted">示範圖待補</span>
    </div>
  );
}
