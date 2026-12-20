"use client";

import { useEffect, useRef } from "react";

/** 對方的畫面與聲音（不翻轉、要出聲） */
export function RemoteView({ stream, className = "" }: { stream: MediaStream | null; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.srcObject = stream;
    void ref.current.play().catch(() => {});
  }, [stream]);
  return <video ref={ref} autoPlay playsInline className={`bg-black object-cover ${className}`} />;
}
