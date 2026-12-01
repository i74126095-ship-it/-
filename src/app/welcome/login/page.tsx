"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { NumberPad } from "@/components/ui/NumberPad";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { loginPreview } from "@/lib/previewAuth";

/** 換裝置登入：好友碼 + 6 位數密碼 */
export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"code" | "pin">("code");
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const r = loginPreview(code, pin);
    if (r.ok) return router.push("/check");
    setPin("");
    setError(
      r.reason === "locked"
        ? `試太多次了，請等 ${r.waitSec} 秒再試。`
        : "好友碼或密碼不對，請再試一次。",
    );
  };

  return (
    <PageShell compact>
      <p className="text-[24px] text-muted">第 {step === "code" ? 1 : 2} 步 / 共 2 步</p>
      {step === "code" ? (
        <>
          <PageTitle title="請輸入您的好友碼" subtitle="6 個數字，註冊時給您的那一組。" />
          <NumberPad label="好友碼" value={code} onChange={setCode} />
        </>
      ) : (
        <>
          <PageTitle title="請輸入密碼" subtitle="註冊時您自己設的 6 個數字。" />
          <NumberPad label="密碼" value={pin} onChange={setPin} />
          {error && (
            <p role="alert" className="text-[24px] font-bold text-danger">
              ⚠ {error}
            </p>
          )}
        </>
      )}
      <div className="flex flex-col gap-4">
        {step === "code" ? (
          <BigButton size="main" fullWidth disabled={code.length < 6} onClick={() => { setError(""); setStep("pin"); }}>
            下一步
          </BigButton>
        ) : (
          <>
            <BigButton size="main" fullWidth disabled={pin.length < 6} onClick={submit}>
              登入
            </BigButton>
            <BigButton variant="secondary" fullWidth onClick={() => { setPin(""); setStep("code"); }}>
              上一步
            </BigButton>
            <BigButton href="/welcome/forgot" variant="secondary" fullWidth>
              我忘記密碼了
            </BigButton>
          </>
        )}
      </div>
      <Card className="border-dashed">
        <p className="text-[24px] text-muted">示範版：只有在這個瀏覽器註冊過的帳號才登入得進去。正式版換什麼裝置都可以。</p>
      </Card>
    </PageShell>
  );
}
