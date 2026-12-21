"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QrScanner } from "@/components/friends/QrScanner";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { NumberPad } from "@/components/ui/NumberPad";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import type { Friend } from "@/data/demo";
import { addFriend, findErrorText, findFriend } from "@/lib/friends";
import { isPreview, useProfile } from "@/lib/useProfile";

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
  const [busy, setBusy] = useState(false);

  const fromLink = (params.get("code") ?? "").replace(/\D/g, "").slice(0, 6);
  useEffect(() => {
    if (state.status !== "no-identity") return;
    router.replace(fromLink.length === 6 ? `/join?code=${fromLink}` : "/welcome");
  }, [state.status, router, fromLink]);

  // 找人：先讓長輩確認名字，再真的加
  const find = useCallback(
    async (digits: string) => {
      if (state.status !== "ready" || busy) return;
      setBusy(true);
      const r = await findFriend(digits, state.profile.friend_code);
      setBusy(false);
      if (!r.ok) return setError(findErrorText(r));
      setError("");
      setFound(r.friend);
    },
    [state, busy],
  );

  const confirmAdd = async (friend: Friend) => {
    if (busy) return;
    setBusy(true);
    const r = await addFriend(friend);
    setBusy(false);
    if (!r.ok) {
      setFound(null);
      return setError(findErrorText(r));
    }
    setAdded(r.friend);
  };

  // 從連結或 QR code 帶著好友碼進來：直接查，畫面跳到「找到了，是不是這位？」
  const autoFound = useRef(false);
  useEffect(() => {
    if (state.status !== "ready" || autoFound.current || fromLink.length !== 6) return;
    autoFound.current = true;
    queueMicrotask(() => void find(fromLink));
  }, [state.status, fromLink, find]);

  if (state.status !== "ready") return <Loading />;

  if (added) {
    return (
      <PageShell demo={isPreview}>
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
      <PageShell demo={isPreview}>
        <PageTitle title="找到了" subtitle="請看看是不是這位朋友。" />
        <Card tone="primary">
          <p className="text-center text-[40px] font-bold">{found.nickname}</p>
          <p className="text-center text-[24px] text-muted">好友碼 {found.code}</p>
        </Card>
        <BigButton
          size="main"
          fullWidth
          disabled={busy}
          onClick={() => confirmAdd(found)}
        >
          {busy ? "加入中，請稍等…" : "對，加為好友"}
        </BigButton>
        <BigButton variant="secondary" fullWidth onClick={() => { setFound(null); setCode(""); }}>
          不是，重打
        </BigButton>
      </PageShell>
    );
  }

  return (
    <PageShell demo={isPreview} compact backHref="/">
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
          <BigButton size="main" fullWidth disabled={code.length < 6 || busy} onClick={() => find(code)}>
            {busy ? "查詢中，請稍等…" : "找這位朋友"}
          </BigButton>
          <BigButton variant="friend" fullWidth onClick={() => setScanning(true)}>
            掃 QR code
          </BigButton>
        </>
      )}
    </PageShell>
  );
}
