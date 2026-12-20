"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { ResetTime } from "@/components/ResetTime";
import { app, cooldownLeftSec, lockUntilNextReset, reachedDailyLimit, rollDay, setMatchContext, ui, useLocked, type Gate, type InviteFriend } from "@/lib/appState";
import { acceptErrorText, answerInvite, startInbox } from "@/lib/invites";
import { MAX_MATCHES_PER_DAY, INVITE_TIMEOUT_SECONDS } from "@/lib/limits";
import { setMyStatus, startPresence } from "@/lib/presence";
import { play, unlockSound } from "@/lib/sound";
import { getSupabase } from "@/lib/supabase/client";

/** 整站共用：日期換了歸零、收到邀請的全螢幕通知、配對前檢查 */
export function Providers({ children }: { children: ReactNode }) {
  // 一打開就檢查是否換天；開著不關也要在早上 5:00 自動換天、解除休息
  useEffect(() => {
    rollDay();
    const t = setInterval(rollDay, 30_000);
    const onVisible = () => document.visibilityState === "visible" && rollDay();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return (
    <>
      {children}
      <PresenceKeeper />
      <PreMatchModal />
      <InviteOverlay />
      <NoticeOverlay />
    </>
  );
}

/** 登入後讓好友看到「在線」；休息中就顯示「休息中」 */
function PresenceKeeper() {
  const locked = useLocked();
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const start = (id: string | null) => {
      startPresence(id);
      void startInbox(id);
    };
    supabase.auth.getSession().then(({ data }) => start(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => start(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => setMyStatus(locked ? "resting" : "online"), [locked]);
  return null;
}

function Fullscreen({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/95 p-6"
    >
      <div className="flex w-full max-w-2xl flex-col items-center gap-8 rounded-3xl border-[3px] border-primary bg-card p-10 text-center">
        {children}
      </div>
    </div>
  );
}

/** 收到邀請：全螢幕 + 提示音，30 秒內回應 */
function InviteOverlay() {
  const invite = ui.use().incomingInvite;
  return invite ? <InviteCard key={invite.id} invite={invite} /> : null;
}

/** 一句話的通知（例如「已經在另一台裝置接受了」） */
function NoticeOverlay() {
  const notice = ui.use().notice;
  if (!notice) return null;
  return (
    <Fullscreen label="通知">
      <p className="text-[32px] font-bold leading-tight">{notice}</p>
      <BigButton size="main" fullWidth onClick={() => ui.set({ notice: "" })}>
        好
      </BigButton>
    </Fullscreen>
  );
}

function InviteCard({ invite }: { invite: InviteFriend }) {
  // 真的邀請用伺服器的到期時間，所有裝置一起倒數
  const [left, setLeft] = useState(() =>
    invite.expiresAt ? Math.max(1, Math.round((invite.expiresAt - Date.now()) / 1000)) : INVITE_TIMEOUT_SECONDS,
  );

  useEffect(() => {
    play("invite");
    const beep = setInterval(() => play("invite"), 3000);
    const tick = setInterval(
      () =>
        setLeft((n) => {
          if (n <= 1) ui.set({ incomingInvite: null }); // 逾時：當作現在不方便
          return n - 1;
        }),
      1000,
    );
    return () => {
      clearInterval(beep);
      clearInterval(tick);
    };
  }, []);

  return (
    <Fullscreen label="收到邀請">
      <p className="text-[40px] font-bold leading-tight">{invite.nickname} 邀請您一起運動</p>
      <p className="text-[28px]" role="timer">
        還有 {Math.max(left, 0)} 秒可以回覆
      </p>
      <div className="flex w-full flex-col gap-4">
        <BigButton
          size="main"
          fullWidth
          onClick={() => {
            unlockSound();
            ui.set({ incomingInvite: null, gate: { kind: "accept", friend: invite } });
          }}
        >
          接受
        </BigButton>
        <BigButton
          variant="secondary"
          fullWidth
          onClick={() => {
            ui.set({ incomingInvite: null });
            if (invite.inviteId) void answerInvite(invite.inviteId, "decline");
          }}
        >
          現在不方便
        </BigButton>
      </div>
    </Fullscreen>
  );
}

/**
 * 配對前檢查（發出邀請、隨機配對、接受邀請都會先經過這裡）：
 * ① 今天是否已運動 2 場 ② 距離上一場是否休息滿 5 分鐘 ③ 再問一次身體狀況
 */
function PreMatchModal() {
  const gate = ui.use().gate;
  // 視窗打開才建立，所以不會在伺服器端預先渲染時讀到現在時間
  return gate ? <GateDialog key={`${gate.kind}-${gate.friend?.id ?? ""}`} gate={gate} /> : null;
}

function GateDialog({ gate }: { gate: NonNullable<Gate> }) {
  const router = useRouter();
  const s = app.use();
  const [now, setNow] = useState(() => Date.now());
  const [refused, setRefused] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const close = () => ui.set({ gate: null });

  if (reachedDailyLimit(s)) {
    return (
      <Fullscreen label="今天運動夠了">
        <p className="text-[40px] font-bold leading-tight">今天運動夠了</p>
        <p className="text-[28px]">今天已經運動 {MAX_MATCHES_PER_DAY} 場了，<ResetTime /> 之後再來吧。</p>
        <p className="text-[24px] text-muted">您還是可以看好友和排行榜。</p>
        <BigButton size="main" fullWidth onClick={close}>
          好
        </BigButton>
      </Fullscreen>
    );
  }

  const cd = cooldownLeftSec(s, now);
  if (cd > 0) {
    const mm = String(Math.floor(cd / 60)).padStart(2, "0");
    const ss = String(cd % 60).padStart(2, "0");
    return (
      <Fullscreen label="再休息一下">
        <p className="text-[40px] font-bold leading-tight">再休息一下</p>
        <p className="text-[72px] font-bold text-primary" role="timer">
          {mm}:{ss}
        </p>
        <p className="text-[28px]">兩場之間要休息 5 分鐘，時間到了就能繼續。</p>
        <BigButton size="main" fullWidth onClick={close}>
          好，我先休息
        </BigButton>
      </Fullscreen>
    );
  }

  if (refused) {
    return (
      <Fullscreen label="先休息一下">
        <p className="text-[40px] font-bold leading-tight">先休息一下</p>
        <p className="text-[28px]">身體不舒服就好好休息，今天不用勉強。</p>
        <p className="text-[24px]">要到 <ResetTime /> 才能再連線。</p>
        <p className="text-[24px] text-muted">對方會收到「現在不方便」。</p>
        <BigButton
          size="main"
          fullWidth
          onClick={() => {
            close();
            router.push("/check/rest");
          }}
        >
          好
        </BigButton>
      </Fullscreen>
    );
  }

  const proceed = () => {
    close();
    if (gate.kind === "random") router.push("/invite/random");
    else if (gate.kind === "direct" && gate.friend) {
      setMatchContext(gate.friend.nickname, true);
      router.push(`/invite/${gate.friend.id}`);
    } else if (gate.kind === "accept" && gate.friend) {
      setMatchContext(gate.friend.nickname, false);
      router.push("/match/demo/camera");
    }
  };

  // 真的邀請：先向伺服器「搶」這個邀請，成功才進房間
  const acceptReal = async (friend: InviteFriend & { inviteId: string }) => {
    setBusy(true);
    const r = await answerInvite(friend.inviteId, "accept");
    setBusy(false);
    close();
    if ("error" in r || !r.matchId) {
      ui.set({ notice: acceptErrorText("error" in r ? r.error : "server") });
      return;
    }
    setMatchContext(friend.nickname, false);
    router.push(`/match/${r.matchId}/camera`);
  };

  return (
    <Fullscreen label="現在身體狀況">
      <p className="text-[40px] font-bold leading-tight">現在身體狀況如何？</p>
      <p className="text-[24px] text-muted">沒有頭暈、胸悶、喘，也沒有哪裡痛，就選「還可以」。</p>
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
        <BigButton
          size="main"
          fullWidth
          disabled={busy}
          onClick={() => {
            const f = gate.friend;
            if (gate.kind === "accept" && f?.inviteId) void acceptReal({ ...f, inviteId: f.inviteId });
            else proceed();
          }}
        >
          {busy ? "連線中，請稍等…" : "還可以"}
        </BigButton>
        <BigButton
          size="main"
          variant="danger"
          fullWidth
          onClick={() => {
            lockUntilNextReset();
            setRefused(true);
            const id = gate.kind === "accept" ? gate.friend?.inviteId : undefined;
            if (id) void answerInvite(id, "decline"); // 對方會收到「現在不方便」
          }}
        >
          不行了
        </BigButton>
      </div>
      <BigButton
        variant="secondary"
        onClick={() => {
          close();
          const id = gate.kind === "accept" ? gate.friend?.inviteId : undefined;
          if (id) void answerInvite(id, "decline");
        }}
      >
        取消
      </BigButton>
    </Fullscreen>
  );
}
