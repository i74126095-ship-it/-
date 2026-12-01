"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "asking" | "on" | "denied" | "unsupported" | "error";

/** 開啟鏡頭。影像只在這台裝置上顯示，不錄影、不上傳。 */
export function useCamera() {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const ref = useRef<MediaStream | null>(null);

  const stop = useCallback(() => {
    ref.current?.getTracks().forEach((t) => t.stop());
    ref.current = null;
    setStream(null);
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      return false;
    }
    setStatus("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      ref.current = s;
      setStream(s);
      setStatus("on");
      return true;
    } catch (e) {
      const name = (e as DOMException).name;
      setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error");
      return false;
    }
  }, []);

  useEffect(() => stop, [stop]);
  return { status, stream, start, stop };
}
