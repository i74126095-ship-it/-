"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfigMissing } from "@/components/ConfigMissing";
import { BigButton } from "@/components/ui/BigButton";
import { BigInput } from "@/components/ui/BigInput";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { getSupabase } from "@/lib/supabase/client";
import { useProfile } from "@/lib/useProfile";

/** 第一次使用：輸入暱稱，建立這台裝置的身分 */
export default function WelcomePage() {
  const state = useProfile();
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // 已經有身分的人不用再填一次
  useEffect(() => {
    if (state.status === "ready") router.replace("/");
  }, [state.status, router]);

  if (state.status === "no-config") return <ConfigMissing />;

  async function submit() {
    const name = nickname.trim();
    if (name.length < 1) return setError("請輸入暱稱，朋友才認得出你。");
    if (name.length > 12) return setError("暱稱最多 12 個字，請縮短一點。");
    const supabase = getSupabase();
    if (!supabase) return;

    setError("");
    setBusy(true);
    try {
      // 沒有登入就先用「匿名登入」取得這台裝置的身分
      const signIn = async () => {
        const { error: e } = await supabase.auth.signInAnonymously();
        return e;
      };
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        const e = await signIn();
        if (e) {
          setError("網站還沒設定好（尚未開啟匿名登入），請聯絡架設網站的人。");
          return;
        }
      }

      let { error: rpcError } = await supabase.rpc("create_profile", { p_nickname: name });
      // 舊的登入已失效（例如後台清掉了使用者）：重新登入再試一次
      if (rpcError?.code === "23503") {
        await supabase.auth.signOut();
        const e = await signIn();
        if (!e) ({ error: rpcError } = await supabase.rpc("create_profile", { p_nickname: name }));
      }
      if (rpcError) {
        setError("沒有成功建立，請檢查網路後再按一次。");
        return;
      }
      router.push("/welcome/code");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <PageTitle title="歡迎來運動" subtitle="先告訴朋友怎麼稱呼您。" />
      <form
        className="flex flex-col gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <BigInput
          id="nickname"
          label="您的暱稱"
          value={nickname}
          onChange={setNickname}
          maxLength={12}
          placeholder="例如：王奶奶"
          hint="最多 12 個字，朋友會看到這個名字。"
          error={error}
          autoFocus
        />
        <BigButton type="submit" size="main" fullWidth disabled={busy}>
          {busy ? "請稍等…" : "開始使用"}
        </BigButton>
      </form>
    </PageShell>
  );
}
