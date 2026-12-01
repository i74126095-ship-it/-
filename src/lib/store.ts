"use client";

import { useSyncExternalStore } from "react";

/** 很小的全域狀態：可選擇存進 localStorage；伺服器端渲染時一律用初始值 */
export function createStore<T extends object>(initial: T, persistKey?: string) {
  let state = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  function load() {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    if (!persistKey) return;
    try {
      const raw = window.localStorage.getItem(persistKey);
      if (raw) state = { ...initial, ...JSON.parse(raw) };
    } catch {
      /* 讀不到就用初始值 */
    }
  }
  const get = () => {
    load();
    return state;
  };
  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  };
  const set = (patch: Partial<T> | ((s: T) => Partial<T>)) => {
    load();
    state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
    if (persistKey) {
      try {
        window.localStorage.setItem(persistKey, JSON.stringify(state));
      } catch {
        /* 存不了也不影響使用 */
      }
    }
    listeners.forEach((l) => l());
  };
  const reset = () => {
    load();
    state = initial;
    if (persistKey) {
      try {
        window.localStorage.removeItem(persistKey);
      } catch {
        /* ignore */
      }
    }
    listeners.forEach((l) => l());
  };
  const use = () => useSyncExternalStore(subscribe, get, () => initial);
  return { get, set, reset, use, subscribe };
}
