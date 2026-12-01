"use client";

const KEY =
  "min-h-[64px] rounded-2xl border-[3px] border-line bg-card text-[32px] font-bold select-none active:bg-bg";

/** 大數字鍵盤：6 格數字 + 0～9 大按鍵，不用叫出手機鍵盤，也不會打錯字 */
export function NumberPad({
  value,
  onChange,
  label,
  length = 6,
}: {
  value: string;
  onChange: (v: string) => void;
  /** 給朗讀軟體的說明，例如「好友碼」「密碼」 */
  label: string;
  length?: number;
}) {
  const add = (d: string) => value.length < length && onChange(value + d);
  return (
    <div className="flex flex-col items-center gap-4" data-pad-value={value}>
      <div
        className="flex gap-2 sm:gap-3"
        role="img"
        aria-label={`${label}：已輸入 ${value.length} 位，共 ${length} 位`}
      >
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className={`flex h-[68px] w-[52px] items-center justify-center rounded-2xl border-[3px] text-[40px] font-bold sm:w-[64px] ${
              i === value.length ? "border-friend bg-card" : "border-line bg-card"
            }`}
          >
            {value[i] ?? ""}
          </span>
        ))}
      </div>
      <div className="grid w-full max-w-[420px] grid-cols-3 gap-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} type="button" className={KEY} onClick={() => add(d)}>
            {d}
          </button>
        ))}
        <button type="button" className={`${KEY} text-[24px] text-danger`} onClick={() => onChange("")}>
          重打
        </button>
        <button type="button" className={KEY} onClick={() => add("0")}>
          0
        </button>
        <button type="button" className={`${KEY} text-[24px]`} onClick={() => onChange(value.slice(0, -1))}>
          刪除
        </button>
      </div>
    </div>
  );
}
