"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RegisterFlow } from "@/components/auth/RegisterFlow";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { DEMO_FRIENDS, type Friend } from "@/data/demo";
import { addFriend, findErrorText, findFriend, rememberPendingFriend } from "@/lib/friends";
import { isPreview, useProfile } from "@/lib/useProfile";

/** 朋友傳來的邀請連結（例如 LINE）：沒註冊就先註冊，完成後自動成為好友 */
export function Join() {
  const code = (useSearchParams().get("code") ?? "").replace(/\D/g, "").slice(0, 6);
  const state = useProfile();
  const router = useRouter();
  // 還沒註冊時查不到名字（要登入才能查），先叫「朋友」；示範版認得示範好友
  const known = isPreview ? DEMO_FRIENDS.find((f) => f.code === code) : undefined;
  const placeholder: Friend = known ?? { id: `new-${code}`, nickname: "朋友", status: "online", code };
  const [inviter, setInviter] = useState<Friend | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const myCode = state.status === "ready" ? state.profile.friend_code : null;
  useEffect(() => {
    if (!myCode || code.length !== 6) return;
    let cancelled = false;
    findFriend(code, myCode).then((r) => {
      if (cancelled) return;
      if (r.ok) setInviter(r.friend);
      else if (r.reason === "already") router.replace("/");
      else setError(findErrorText(r));
    });
    return () => {
      cancelled = true;
    };
  }, [myCode, code, router]);

  if (state.status === "loading") return <Loading />;

  if (state.status === "ready") {
    if (error) {
      return (
        <PageShell>
          <PageTitle title="沒辦法加好友" subtitle={error} />
          <BigButton href="/" size="main" fullWidth>
            回首頁
          </BigButton>
        </PageShell>
      );
    }
    if (!inviter) return <Loading />;
    return (
      <PageShell demo={isPreview}>
        <PageTitle title={`${inviter.nickname} 邀請您當好友`} subtitle="要加為好友嗎？" />
        <Card tone="primary">
          <p className="text-center text-[40px] font-bold">{inviter.nickname}</p>
          <p className="text-center text-[24px] text-muted">好友碼 {inviter.code}</p>
        </Card>
        <BigButton
          size="main"
          fullWidth
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await addFriend(inviter);
            setBusy(false);
            if (r.ok) router.push("/");
            else setError(findErrorText(r));
          }}
        >
          {busy ? "加入中，請稍等…" : "好，加為好友"}
        </BigButton>
        <BigButton href="/" variant="secondary" fullWidth>
          先不要
        </BigButton>
      </PageShell>
    );
  }

  return (
    <PageShell compact>
      <RegisterFlow inviter={placeholder} />
      {!isPreview && code.length === 6 && (
        <div className="flex flex-col gap-3 border-t-2 border-line pt-6">
          <p className="text-[24px] text-muted">已經在別的手機或平板用過這個網站了嗎？</p>
          <BigButton
            variant="secondary"
            fullWidth
            onClick={() => {
              rememberPendingFriend(code);
              router.push("/welcome/login");
            }}
          >
            我已經在別的裝置用過了
          </BigButton>
        </div>
      )}
    </PageShell>
  );
}
