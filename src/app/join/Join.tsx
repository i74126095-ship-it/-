"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { RegisterFlow } from "@/components/auth/RegisterFlow";
import { BigButton } from "@/components/ui/BigButton";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { DEMO_FRIENDS, type Friend } from "@/data/demo";
import { app } from "@/lib/appState";
import { useProfile } from "@/lib/useProfile";

/** 朋友傳來的邀請連結（例如 LINE）：沒註冊就先註冊，完成後自動成為好友 */
export function Join() {
  const code = useSearchParams().get("code") ?? "";
  const state = useProfile();
  const router = useRouter();
  const known = DEMO_FRIENDS.find((f) => f.code === code);
  // 示範：不認識的好友碼，用「朋友」當名字
  const inviter: Friend = known ?? { id: `new-${code}`, nickname: "朋友", status: "online", code };

  if (state.status === "loading") return <Loading />;

  if (state.status === "ready") {
    return (
      <PageShell demo>
        <PageTitle title={`${inviter.nickname} 邀請您當好友`} subtitle="要加為好友嗎？" />
        <BigButton
          size="main"
          fullWidth
          onClick={() => {
            if (!app.get().extraFriends.some((f) => f.code === code) && !known) {
              app.set((s) => ({ extraFriends: [...s.extraFriends, inviter] }));
            }
            router.push("/");
          }}
        >
          好，加為好友
        </BigButton>
        <BigButton href="/" variant="secondary" fullWidth>
          先不要
        </BigButton>
      </PageShell>
    );
  }

  return (
    <PageShell compact>
      <RegisterFlow inviter={inviter} />
    </PageShell>
  );
}
