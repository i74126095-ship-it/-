"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { app, markFeelingAsked } from "@/lib/appState";
import { useProfile } from "@/lib/useProfile";

/** 登入總評估：一打開網站就問今天身體狀況 */
export default function CheckPage() {
  const state = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
  }, [state.status, router]);

  if (state.status !== "ready") return <Loading />;

  const answer = (feeling: "ok" | "bad") => {
    app.set({ feeling });
    markFeelingAsked();
    if (feeling === "bad") router.push("/check/rest");
    // 還可以：今天還沒評估動作等級就先評估，否則直接進首頁
    else router.push(app.get().level === 0 ? "/check/level" : "/");
  };

  return (
    <PageShell>
      <PageTitle
        title={`${state.profile.nickname}，今天身體狀況如何？`}
        subtitle="沒有頭暈、胸悶、喘，也沒有哪裡痛，就選「還可以」。"
      />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <BigButton size="main" fullWidth onClick={() => answer("ok")}>
          還可以
        </BigButton>
        <BigButton size="main" variant="danger" fullWidth onClick={() => answer("bad")}>
          不行了
        </BigButton>
      </div>
    </PageShell>
  );
}
