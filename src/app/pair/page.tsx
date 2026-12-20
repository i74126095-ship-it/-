"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { authErrorText, createPairCodeAny } from "@/lib/auth";
import { PAIR_VALID_MS } from "@/lib/pairRules";
import { useProfile } from "@/lib/useProfile";

const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;

/** 臨時密碼卡：6 位數、倒數、過期後要重新產生 */
function CodeCard({ code, expiresAt, onRegenerate }: { code: string; expiresAt: number; onRegenerate: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const expired = left === 0;
  return (
    <Card tone={expired ? "warn" : "primary"}>
      <p className="text-center text-[24px] text-muted">臨時密碼</p>
      <p
        data-pair-code={code}
        className={`text-center text-[72px] font-bold tracking-widest ${expired ? "text-muted line-through" : "text-primary"}`}
        aria-label={`臨時密碼 ${code.split("").join(" ")}`}
      >
        {code.slice(0, 3)} {code.slice(3)}
      </p>
      <p className="text-center text-[28px]" role="timer">
        {expired ? "已經過期了，請重新產生。" : `還有 ${mmss(left)} 可以用，只能用一次`}
      </p>
      <div className="mt-4">
        <BigButton variant={expired ? "primary" : "secondary"} fullWidth onClick={onRegenerate}>
          重新產生
        </BigButton>
      </div>
    </Card>
  );
}

/** 在原本的裝置上，產生臨時密碼，讓新的手機、平板可以登入同一個身分 */
export default function PairPage() {
  const state = useProfile();
  const router = useRouter();
  const [pair, setPair] = useState<{ code: string; expiresAt: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    const r = await createPairCodeAny();
    setBusy(false);
    if ("error" in r) return setError(authErrorText(r.error));
    setPair(r);
  };

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
  }, [state.status, router]);

  if (state.status !== "ready") return <Loading />;

  return (
    <PageShell backHref="/">
      <PageTitle title="在另一台裝置使用" subtitle="按下按鈕，會出現一組臨時密碼。" />
      {!pair ? (
        <BigButton size="main" fullWidth disabled={busy} onClick={generate}>
          {busy ? "產生中，請稍等…" : "產生臨時密碼"}
        </BigButton>
      ) : (
        <CodeCard key={pair.code} code={pair.code} expiresAt={pair.expiresAt} onRegenerate={generate} />
      )}
      {error && (
        <p role="alert" className="text-center text-[24px] font-bold text-danger">
          ⚠ {error}
        </p>
      )}
      <Card>
        <p className="mb-2 text-[28px] font-bold">接下來這樣做：</p>
        <ol className="list-decimal space-y-2 pl-8 text-[24px]">
          <li>在新的手機或平板，打開這個網站。</li>
          <li>選「我已經在別的裝置用過了」。</li>
          <li>輸入上面的 6 個數字，按「登入」。</li>
        </ol>
        <p className="mt-3 text-[24px] text-muted">
          臨時密碼 {PAIR_VALID_MS / 60000} 分鐘內有效，只能用一次。請不要告訴別人。
        </p>
      </Card>
    </PageShell>
  );
}
