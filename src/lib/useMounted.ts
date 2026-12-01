"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** 畫面在瀏覽器掛載後才回傳 true；用來避免伺服器與瀏覽器畫面不一致 */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}
