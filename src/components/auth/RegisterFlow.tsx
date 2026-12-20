"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { BigInput } from "@/components/ui/BigInput";
import { PageTitle } from "@/components/ui/PageTitle";
import type { Friend } from "@/data/demo";
import { authErrorText, registerAccount } from "@/lib/auth";
import { addFriend } from "@/lib/friends";

/** 第一次使用：只要輸入暱稱，不用設密碼。從朋友的邀請連結進來時，完成後自動成為好友。 */
export function RegisterFlow({ inviter }: { inviter?: Friend }) {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const name = nickname.trim();
    if (name.length < 1) return setError("請輸入暱稱，朋友才認得出您。");
    if (name.length > 12) return setError("暱稱最多 12 個字，請縮短一點。");
    setBusy(true);
    const r = await registerAccount(name);
    if (!r.ok) {
      setBusy(false);
      return setError(authErrorText(r.error));
    }
    // 從邀請連結進來：註冊完自動和邀請人成為好友（失敗也不擋註冊，之後可以再用好友碼加）
    if (inviter?.code) await addFriend(inviter);
    router.push("/welcome/code");
  };

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <PageTitle
        title={inviter ? `${inviter.nickname} 邀請您一起運動` : "您好！怎麼稱呼您？"}
        subtitle={inviter ? "先告訴朋友怎麼稱呼您。完成後，你們就是好友了。" : "朋友會看到這個名字。不用設密碼。"}
      />
      <BigInput
        id="nickname"
        label="您的暱稱"
        value={nickname}
        onChange={setNickname}
        maxLength={12}
        placeholder="例如：王奶奶"
        hint="最多 12 個字"
        error={error}
        autoFocus
      />
      <BigButton type="submit" size="main" fullWidth disabled={busy}>
        {busy ? "建立中，請稍等…" : "完成"}
      </BigButton>
    </form>
  );
}
