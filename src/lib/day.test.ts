import { describe, expect, it } from "vitest";
import { dayKeyAt, nextResetAt, nextResetLabel } from "./day";

// 台灣時間（UTC+8）的時間點
const tw = (iso: string) => Date.parse(`${iso}+08:00`);

describe("一天從台灣時間早上 5:00 開始", () => {
  it("早上 4:59 還算前一天，5:00 才是新的一天", () => {
    expect(dayKeyAt(tw("2026-12-02T04:59:59"))).toBe("2026-12-01");
    expect(dayKeyAt(tw("2026-12-02T05:00:00"))).toBe("2026-12-02");
  });

  it("午夜 0:00 不會換天", () => {
    expect(dayKeyAt(tw("2026-12-01T23:59:59"))).toBe("2026-12-01");
    expect(dayKeyAt(tw("2026-12-02T00:00:00"))).toBe("2026-12-01");
  });

  it("晚上不舒服 → 下一次恢復是隔天早上 5:00", () => {
    expect(nextResetAt(tw("2026-12-01T21:30:00"))).toBe(tw("2026-12-02T05:00:00"));
    expect(nextResetLabel(tw("2026-12-01T21:30:00"))).toBe("明天早上 5:00");
  });

  it("凌晨 3 點不舒服 → 今天早上 5:00 就恢復", () => {
    expect(nextResetAt(tw("2026-12-02T03:00:00"))).toBe(tw("2026-12-02T05:00:00"));
    expect(nextResetLabel(tw("2026-12-02T03:00:00"))).toBe("今天早上 5:00");
  });

  it("剛好 5:00 → 已經是新的一天，下一次是隔天 5:00", () => {
    expect(nextResetAt(tw("2026-12-02T05:00:00"))).toBe(tw("2026-12-03T05:00:00"));
    expect(nextResetLabel(tw("2026-12-02T05:00:00"))).toBe("明天早上 5:00");
  });

  it("跨月、跨年也正確", () => {
    expect(dayKeyAt(tw("2027-01-01T04:00:00"))).toBe("2026-12-31");
    expect(nextResetAt(tw("2026-12-31T22:00:00"))).toBe(tw("2027-01-01T05:00:00"));
  });
});
