"use client";

import { useSyncExternalStore } from "react";
import { nextResetLabel } from "@/lib/day";

const noop = () => () => {};

/** 顯示「明天早上 5:00」（凌晨 0～5 點時顯示「今天早上 5:00」）。伺服器端先顯示「明天」，掛載後換成正確的。 */
export function ResetTime() {
  const label = useSyncExternalStore(
    noop,
    () => nextResetLabel(Date.now()),
    () => "明天早上 5:00",
  );
  return <span className="font-bold">{label}</span>;
}
