"use client";

import { QRCodeSVG } from "qrcode.react";
import type { Profile } from "@/types";

/** 把 123456 顯示成「123 456」，比較好念、好記 */
function formatCode(code: string) {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

/** 我的好友碼：6 位數字 + QR code */
export function MyCode({ profile }: { profile: Profile }) {
  const link = `${window.location.origin}/friends/add?code=${profile.friend_code}`;
  return (
    <section className="flex flex-col items-center gap-6 rounded-3xl border-[3px] border-line bg-card p-8">
      <p className="text-[28px]">{profile.nickname}，這是您的好友碼</p>
      <p
        className="text-[72px] font-bold tracking-widest text-primary"
        aria-label={`好友碼 ${profile.friend_code.split("").join(" ")}`}
      >
        {formatCode(profile.friend_code)}
      </p>
      <div className="rounded-2xl bg-white p-4">
        <QRCodeSVG value={link} size={220} />
      </div>
      <p className="text-center text-[24px] text-muted">
        把這組數字念給朋友，或請朋友用相機掃上面的圖，就能加您為好友。
      </p>
    </section>
  );
}
