"use client";

import { useEffect, useRef, useState } from "react";

/** 掃 QR code 加好友：開鏡頭掃對方的好友碼圖。影像只在這台裝置上處理。 */
export function QrScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const [message, setMessage] = useState("正在開啟鏡頭…");
  const done = useRef(false);

  useEffect(() => {
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;
    let cancelled = false;
    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        scanner = new Html5Qrcode("qr-reader");
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (text) => {
            if (done.current) return;
            // 掃到的是 https://…/join?code=123456（舊版是 /friends/add?code=），或單純 6 位數字
            const m = text.match(/code=(\d{6})/) ?? text.match(/^(\d{6})$/);
            if (m) {
              done.current = true;
              onCode(m[1]);
            }
          },
          () => {},
        );
        if (!cancelled) setMessage("把朋友的 QR code 放進框裡");
      } catch {
        if (!cancelled) setMessage("開不了鏡頭。請允許使用鏡頭，或改用輸入數字。");
      }
    })();
    return () => {
      cancelled = true;
      scanner?.stop().then(() => scanner?.clear()).catch(() => {});
    };
  }, [onCode]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div id="qr-reader" className="w-full max-w-md overflow-hidden rounded-2xl bg-black" />
      <p className="text-[24px]" role="status">
        {message}
      </p>
      <button
        type="button"
        onClick={onClose}
        className="min-h-[64px] rounded-2xl border-[3px] border-primary bg-card px-8 text-[28px] font-bold text-primary"
      >
        不掃了，改輸入數字
      </button>
    </div>
  );
}
