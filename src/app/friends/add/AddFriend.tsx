"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QrScanner } from "@/components/friends/QrScanner";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { NumberPad } from "@/components/ui/NumberPad";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { DEMO_FRIENDS, type Friend } from "@/data/demo";
import { app } from "@/lib/appState";
import { useProfile } from "@/lib/useProfile";

/** 加好友：用大數字鍵盤輸入好友碼（或掃 QR code），找到人之後先確認名字再加 */
export function AddFriend() {
  const state = useProfile();
  const router = useRouter();
  const params = useSearchParams();
  const [code, setCode] = useState((params.get("code") ?? "").replace(/\D/g, "").slice(0, 6));
  const [error, setError] = useState("");
  const [found, setFound] = useState<Friend | null>(null);
  const [added, setAdded] = useState<Friend | null>(null);
  const [scanning, setScanning] = useState(false);
  const extra = app.use().extraFriends;

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
  }, [state.status, router]);

  // 找人（示範：任何其他 6 位數都當成新朋友；接上資料庫後會真的查詢）
  const find = useCallback(
    (digits: string) => {
      if (state.status !== "ready") return;
      if (digits === state.profile.friend_code) return setError("這是您自己的號碼。請輸入朋友的好友碼。");
      if ([...DEMO_FRIENDS, ...extra].some((f) => f.code === digits)) return setError("這位已經是您的好友了。");
      if (digits === "000000") return setError("找不到這組號碼。請朋友再把好友碼念一次。");
      setError("");
      setFound({ id: `new-${digits}`, nickname: `新朋友 ${digits.slice(-3)}`, status: "online", code: digits });
    },
    [state, extra],
  );

  if (state.status !== "ready") return <Loading />;

  if (added) {
    return (
      <PageShell demo>
        <PageTitle title="加好友成功" subtitle={`${added.nickname} 已經是您的好友了。`} />
        <BigButton href="/" size="main" fullWidth>
          回首頁
        </BigButton>
        <BigButton variant="secondary" fullWidth onClick={() => { setAdded(null); setFound(null); setCode(""); }}>
          再加一位
        </BigButton>
      </PageShell>
    );
  }

  if (found) {
    return (
      <PageShell demo>
        <PageTitle title="找到了" subtitle="請看看是不是這位朋友。" />
        <Card tone="primary">
          <p className="text-center text-[40px] font-bold">{found.nickname}</p>
          <p className="text-center text-[24px] text-muted">好友碼 {found.code}</p>
        </Card>
        <BigButton
          size="main"
          fullWidth
          onClick={() => {
            app.set((s) => ({ extraFriends: [...s.extraFriends, found] }));
            setAdded(found);
          }}
        >
          對，加為好友
        </BigButton>
        <BigButton variant="secondary" fullWidth onClick={() => { setFound(null); setCode(""); }}>
          不是，重打
        </BigButton>
      </PageShell>
    );
  }

  return (
    <PageShell demo compact backHref="/">
      <PageTitle title="加好友" subtitle="請朋友把好友碼念給您，用下面的數字鍵輸入。" />
      {scanning ? (
        <Card>
          <QrScanner
            onCode={(c) => {
              setScanning(false);
              setCode(c);
              find(c);
            }}
            onClose={() => setScanning(false)}
          />
        </Card>
      ) : (
        <>
          <NumberPad label="朋友的好友碼" value={code} onChange={(v) => { setCode(v); setError(""); }} />
          {error && (
            <p role="alert" className="text-center text-[24px] font-bold text-danger">
              ⚠ {error}
            </p>
          )}
          <BigButton size="main" fullWidth disabled={code.length < 6} onClick={() => find(code)}>
            找這位朋友
          </BigButton>
          <BigButton variant="friend" fullWidth onClick={() => setScanning(true)}>
            掃 QR code
          </BigButton>
        </>
      )}
    </PageShell>
  );
}
