"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { DEMO_FRIENDS, type Friend } from "@/data/demo";
import { app, setMatchContext } from "@/lib/appState";
import { INVITE_TIMEOUT_SECONDS } from "@/lib/limits";
import { useFriends } from "@/lib/friends";
import { answerInvite, sendInvite, watchInvite } from "@/lib/invites";
import { useMounted } from "@/lib/useMounted";
import { isPreview } from "@/lib/useProfile";

type Wait = {
  friend: Friend | null;
  asked: string[];
  left: number;
  notice: string;
  nobody: boolean;
};

const allFriends = () => [...DEMO_FRIENDS, ...app.get().extraFriends];

/** 選要邀請的人：指定的人，或隨機配對時從「在線、還沒問過」的好友裡挑 */
function choose(id: string, asked: string[]): Friend | undefined {
  if (id !== "random") return allFriends().find((f) => f.id === id);
  const pool = allFriends().filter((f) => f.status === "online" && !asked.includes(f.id));
  return pool[Math.floor(Math.random() * pool.length)];
}

function start(id: string): Wait {
  const friend = choose(id, []);
  return friend
    ? { friend, asked: [friend.id], left: INVITE_TIMEOUT_SECONDS, notice: "", nobody: false }
    : { friend: null, asked: [], left: 0, notice: "", nobody: true };
}

/** 對方拒絕或逾時：隨機配對換下一位，指定邀請就結束 */
function decline(id: string, w: Wait): Wait {
  const name = w.friend?.nickname ?? "對方";
  if (id !== "random") return { ...w, friend: null, nobody: true, notice: `${name} 現在不方便。` };
  const next = choose(id, w.asked);
  if (!next) return { ...w, friend: null, nobody: true, notice: `${name} 現在不方便，目前沒有其他好友方便。` };
  return {
    friend: next,
    asked: [...w.asked, next.id],
    left: INVITE_TIMEOUT_SECONDS,
    notice: `${name} 現在不方便，正在找下一位…`,
    nobody: false,
  };
}

/** 等待對方回應：30 秒倒數，可取消。隨機配對被拒絕或逾時會換下一位。 */
export function Waiting() {
  const mounted = useMounted();
  if (!mounted) return <Loading />;
  return isPreview ? <WaitingInner /> : <RealWaiting />;
}

function WaitingInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [w, setW] = useState<Wait>(() => start(id));
  const active = w.friend !== null;

  useEffect(() => {
    if (!active) return;
    const t = setInterval(
      () => setW((s) => (!s.friend ? s : s.left <= 1 ? decline(id, s) : { ...s, left: s.left - 1 })),
      1000,
    );
    return () => clearInterval(t);
  }, [active, id]);

  if (w.nobody || !w.friend) {
    return (
      <PageShell demo>
        <PageTitle
          title={w.notice || "目前沒有好友在線"}
          subtitle={w.notice ? undefined : "稍後再試試看。"}
        />
        <BigButton href="/" size="main" fullWidth>
          回首頁
        </BigButton>
      </PageShell>
    );
  }

  const friend = w.friend;
  return (
    <PageShell demo>
      <PageTitle title={`正在邀請 ${friend.nickname}…`} subtitle={w.notice || "等對方按「接受」。"} />
      <Card tone="primary">
        <p className="text-center text-[72px] font-bold text-primary" role="timer">
          {Math.max(w.left, 0)}
        </p>
        <p className="text-center text-[24px]">秒內沒有回應就會取消</p>
        <div
          className="mt-4 h-4 w-full overflow-hidden rounded-full bg-bg"
          role="progressbar"
          aria-label="等待時間"
          aria-valuemin={0}
          aria-valuemax={INVITE_TIMEOUT_SECONDS}
          aria-valuenow={Math.max(w.left, 0)}
        >
          <div
            className="h-full bg-primary transition-all duration-1000 ease-linear"
            style={{ width: `${(Math.max(w.left, 0) / INVITE_TIMEOUT_SECONDS) * 100}%` }}
          />
        </div>
      </Card>
      <BigButton href="/" size="main" variant="secondary" fullWidth>
        取消
      </BigButton>

      <Card className="border-dashed">
        <p className="mb-3 text-[24px] font-bold text-muted">示範：請按下面的按鈕，模擬對方的回應</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <BigButton
            variant="friend"
            fullWidth
            onClick={() => {
              setMatchContext(friend.nickname, true);
              router.push("/match/demo/camera");
            }}
          >
            對方接受
          </BigButton>
          <BigButton variant="secondary" fullWidth onClick={() => setW((s) => decline(id, s))}>
            對方拒絕
          </BigButton>
        </div>
      </Card>
    </PageShell>
  );
}

/** 真的邀請：伺服器記錄邀請，對方所有裝置都會跳出通知；對方接受後雙方進同一個視訊房間 */
function RealWaiting() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { friends } = useFriends();
  const [friend, setFriend] = useState<Friend | null>(null);
  const [inviteId, setInviteId] = useState<string | null>(null);
  const [left, setLeft] = useState(INVITE_TIMEOUT_SECONDS);
  const [notice, setNotice] = useState("");
  const [done, setDone] = useState(false);
  const asked = useRef<string[]>([]);

  // 換下一位（隨機配對）或結束（指定邀請）
  const next = (why: string) => {
    setInviteId(null);
    const pool = id === "random" ? (friends ?? []).filter((f) => f.status === "online" && !asked.current.includes(f.id)) : [];
    const f = pool[Math.floor(Math.random() * pool.length)];
    if (f) {
      setNotice(`${why}正在找下一位…`);
      setLeft(INVITE_TIMEOUT_SECONDS);
      setFriend(f);
    } else {
      setFriend(null);
      setNotice(why || "目前沒有好友在線。");
      setDone(true);
    }
  };

  // 一開始：決定要邀請誰
  const started = useRef(false);
  useEffect(() => {
    if (!friends || started.current) return;
    started.current = true;
    queueMicrotask(() => {
      if (id === "random") return next("");
      const f = friends.find((x) => x.id === id);
      if (f) setFriend(f);
      else {
        setNotice("找不到這位好友。");
        setDone(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [friends, id]);

  // 有對象就發出邀請
  useEffect(() => {
    if (!friend) return;
    let cancelled = false;
    asked.current.push(friend.id);
    sendInvite(friend.id).then((r) => {
      if (cancelled) return;
      if ("id" in r) setInviteId(r.id);
      else {
        setFriend(null);
        setNotice(r.error === "network" ? "連不上網路，請確認網路後再試一次。" : "邀請沒有送出去，請過一下再試。");
        setDone(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [friend]);

  // 等對方回應
  useEffect(() => {
    if (!inviteId || !friend) return;
    const stop = watchInvite(inviteId, (row) => {
      if (row.status === "accepted" && row.match_id) {
        setMatchContext(friend.nickname, true);
        router.push(`/match/${row.match_id}/camera`);
      } else if (row.status === "declined" || row.status === "expired") {
        next(`${friend.nickname} 現在不方便。`);
      }
    });
    // 時間到：取消這次邀請，換下一位或結束
    const deadline = Date.now() + INVITE_TIMEOUT_SECONDS * 1000;
    const t = setInterval(() => {
      const l = Math.ceil((deadline - Date.now()) / 1000);
      setLeft(l);
      if (l <= 0) {
        clearInterval(t);
        void answerInvite(inviteId, "cancel");
        next(`${friend.nickname} 沒有回應。`);
      }
    }, 1000);
    return () => {
      stop();
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inviteId, friend]);


  if (done || (!friend && friends)) {
    return (
      <PageShell>
        <PageTitle title={notice || "目前沒有好友在線"} subtitle="稍後再試試看。" />
        <BigButton href="/" size="main" fullWidth>
          回首頁
        </BigButton>
      </PageShell>
    );
  }
  if (!friend) return <Loading />;

  return (
    <PageShell>
      <PageTitle title={`正在邀請 ${friend.nickname}…`} subtitle={notice || "等對方按「接受」。"} />
      <Card tone="primary">
        <p className="text-center text-[72px] font-bold text-primary" role="timer">
          {Math.max(left, 0)}
        </p>
        <p className="text-center text-[24px]">秒內沒有回應就會取消</p>
      </Card>
      <BigButton
        size="main"
        variant="secondary"
        fullWidth
        onClick={() => {
          if (inviteId) void answerInvite(inviteId, "cancel");
          router.push("/");
        }}
      >
        取消
      </BigButton>
    </PageShell>
  );
}
