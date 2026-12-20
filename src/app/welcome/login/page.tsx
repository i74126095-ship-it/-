"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { NumberPad } from "@/components/ui/NumberPad";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { authErrorText, redeemPairCodeAny } from "@/lib/auth";
import { isPreview } from "@/lib/useProfile";

/** 換到新裝置：輸入原本裝置上產生的 6 位數臨時密碼 */
export default function LoginPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    const r = await redeemPairCodeAny(code);
    if (r.ok) return router.push("/check");
    setBusy(false);
    setCode("");
    if (r.reason === "locked") setError(`試太多次了，請等 ${r.waitSec} 秒再試。`);
    else if (r.reason === "wrong") setError("這組臨時密碼不對，或已經過期了。請回到原本的裝置，按「重新產生」。");
    else setError(authErrorText(r.reason));
  };

  return (
    <PageShell compact>
      <PageTitle title="請輸入臨時密碼" subtitle="在原本的手機或平板，按「我要在另一台裝置使用」，就會出現 6 個數字。" />
      <NumberPad label="臨時密碼" value={code} onChange={(v) => { setCode(v); setError(""); }} />
      {error && (
        <p role="alert" className="text-center text-[24px] font-bold text-danger">
          ⚠ {error}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <BigButton size="main" fullWidth disabled={code.length < 6 || busy} onClick={submit}>
          {busy ? "登入中，請稍等…" : "登入"}
        </BigButton>
        <BigButton href="/welcome/forgot" variant="secondary" fullWidth>
          我沒有原本的裝置了
        </BigButton>
      </div>
      {isPreview && (
        <Card className="border-dashed">
          <p className="text-[24px] text-muted">示範版：只能在同一個瀏覽器裡試。正式版換什麼裝置都可以。</p>
        </Card>
      )}
    </PageShell>
  );
}
