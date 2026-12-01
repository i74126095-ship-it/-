"use client";

import { useEffect, useRef } from "react";

/** 顯示鏡頭畫面（左右翻轉，像照鏡子） */
export function CameraView({ stream, className = "" }: { stream: MediaStream | null; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      muted
      playsInline
      className={`bg-black object-cover [transform:scaleX(-1)] ${className}`}
    />
  );
}
