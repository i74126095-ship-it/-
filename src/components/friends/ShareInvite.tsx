"use client";

import { useState } from "react";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import type { Profile } from "@/types";

/** 把邀請連結傳給朋友（LINE、簡訊都可以）。朋友點開連結，設好密碼就自動成為好友。 */
export function ShareInvite({ profile }: { profile: Profile }) {
  const [msg, setMsg] = useState("");
  // openExternalBrowser=1：在 LINE 裡點開時，改用手機平常的瀏覽器（Safari / Chrome），才會是已登入的狀態
  const link = `${window.location.origin}/join?code=${profile.friend_code}&openExternalBrowser=1`;
  const text = `${profile.nickname} 邀請您一起來運動！點這個連結就可以加我為好友：`;

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "長輩一起動", text, url: link });
        return setMsg("");
      }
      await navigator.clipboard.writeText(`${text}\n${link}`);
      setMsg("已經複製好了。請打開 LINE，在對話裡貼上，傳給朋友。");
    } catch {
      setMsg("沒辦法自動複製，請按住下面的連結選取，再複製。");
    }
  };

  return (
    <Card tone="primary">
      <p className="mb-2 text-[32px] font-bold">傳邀請給朋友</p>
      <p className="mb-4 text-[24px]">用 LINE 傳連結，朋友點開就能加您，不用輸入數字。</p>
      <BigButton variant="friend" fullWidth onClick={share}>
        傳邀請給朋友
      </BigButton>
      {msg && (
        <p role="status" className="mt-3 text-[24px] font-bold text-primary">
          {msg}
        </p>
      )}
      <p className="mt-3 break-all text-[24px] text-muted">{link}</p>
    </Card>
  );
}
