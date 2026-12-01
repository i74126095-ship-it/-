"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { BigInput } from "@/components/ui/BigInput";
import { NumberPad } from "@/components/ui/NumberPad";
import { PageTitle } from "@/components/ui/PageTitle";
import type { Friend } from "@/data/demo";
import { app } from "@/lib/appState";
import { registerPreview } from "@/lib/previewAuth";

type Step = "name" | "pin" | "pin2";
const STEP_NO: Record<Step, number> = { name: 1, pin: 2, pin2: 3 };

/** 第一次使用：暱稱 → 設 6 位數密碼 → 再輸入一次。從朋友的邀請連結進來時，完成後會自動成為好友。 */
export function RegisterFlow({ inviter }: { inviter?: Friend }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("name");
  const [nickname, setNickname] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [error, setError] = useState("");

  const next = () => {
    if (step === "name") {
      const name = nickname.trim();
      if (name.length < 1) return setError("請輸入暱稱，朋友才認得出您。");
      if (name.length > 12) return setError("暱稱最多 12 個字，請縮短一點。");
      setError("");
      return setStep("pin");
    }
    if (step === "pin") return setStep("pin2");
    // pin2：兩次要一樣
    if (pin2 !== pin) {
      setPin2("");
      return setError("兩次輸入的不一樣，請再輸入一次。");
    }
    registerPreview(nickname.trim(), pin);
    if (inviter) app.set((s) => ({ extraFriends: [...s.extraFriends, inviter] }));
    router.push("/welcome/code");
  };

  const back = () => {
    setError("");
    if (step === "pin2") setPin2("");
    setStep(step === "pin2" ? "pin" : "name");
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[24px] text-muted">第 {STEP_NO[step]} 步 / 共 3 步</p>

      {step === "name" && (
        <>
          <PageTitle
            title={inviter ? `${inviter.nickname} 邀請您一起運動` : "您好！怎麼稱呼您？"}
            subtitle={inviter ? "先告訴朋友怎麼稱呼您。設好之後，你們就是好友了。" : "朋友會看到這個名字。"}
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
        </>
      )}
      {step === "pin" && (
        <>
          <PageTitle
            title="設定一組密碼"
            subtitle="6 個數字。換手機或平板登入時要用，請記起來，或抄在家裡看得到的地方。"
          />
          <NumberPad label="密碼" value={pin} onChange={setPin} />
        </>
      )}
      {step === "pin2" && (
        <>
          <PageTitle title="再輸入一次" subtitle="確認剛才的密碼有沒有按對。" />
          <NumberPad label="再輸入一次密碼" value={pin2} onChange={setPin2} />
          {error && (
            <p role="alert" className="text-[24px] font-bold text-danger">
              ⚠ {error}
            </p>
          )}
        </>
      )}

      <div className="flex flex-col gap-3">
        <BigButton
          size="main"
          fullWidth
          disabled={(step === "pin" && pin.length < 6) || (step === "pin2" && pin2.length < 6)}
          onClick={next}
        >
          {step === "pin2" ? "完成" : "下一步"}
        </BigButton>
        {step !== "name" && (
          <BigButton variant="secondary" fullWidth onClick={back}>
            上一步
          </BigButton>
        )}
      </div>
    </div>
  );
}
