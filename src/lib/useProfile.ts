"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { PREVIEW_KEY } from "@/lib/previewAuth";
import type { Profile } from "@/types";

export type ProfileState =
  | { status: "loading" }
  | { status: "no-identity" } // 這台裝置還沒有身分（要輸入暱稱）
  | { status: "ready"; profile: Profile }
  | { status: "error"; message: string };

/** 還沒設定 Supabase 時的預覽模式：身分只存在這個瀏覽器（見 previewAuth.ts） */
export const isPreview = !isSupabaseConfigured;

/** 讀取這台裝置的身分與個人資料 */
export function useProfile(): ProfileState & { reload: () => void } {
  const [state, setState] = useState<ProfileState>({ status: "loading" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const supabase = getSupabase();

    (async () => {
      if (!supabase) {
        let raw: string | null = null;
        try {
          raw = window.localStorage.getItem(PREVIEW_KEY);
        } catch {
          /* ignore */
        }
        if (!cancelled) {
          setState(raw ? { status: "ready", profile: JSON.parse(raw) as Profile } : { status: "no-identity" });
        }
        return;
      }
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData.session;
      if (!session) {
        if (!cancelled) setState({ status: "no-identity" });
        return;
      }
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        setState({ status: "error", message: "連線不順，請檢查網路後重新整理。" });
      } else if (!data) {
        // 有登入但還沒填暱稱（例如填到一半就關掉）
        setState({ status: "no-identity" });
      } else {
        setState({ status: "ready", profile: data as Profile });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { ...state, reload };
}
