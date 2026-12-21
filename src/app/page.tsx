"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ResetTime } from "@/components/ResetTime";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { StatusTag } from "@/components/ui/StatusTag";
import { BADGES, type Friend } from "@/data/demo";
import { app, feelingAsked, reachedDailyLimit, ui, useLocked } from "@/lib/appState";
import { MAX_MATCHES_PER_DAY } from "@/lib/limits";
import { takePendingFriend, useFriends } from "@/lib/friends";
import { unlockSound } from "@/lib/sound";
import { useProfile } from "@/lib/useProfile";

function Stat({ label, value, unit }: { label: string; value: string | number; unit: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border-[3px] border-line bg-bg p-4">
      <span className="text-[24px] text-muted">{label}</span>
      <span className="text-[40px] font-bold leading-none text-primary">
        {value}
        <span className="ml-2 text-[24px] font-normal text-fg">{unit}</span>
      </span>
    </div>
  );
}

/** 首頁：好友列表與在線狀態、連續天數、本週得分、配對入口 */
export default function HomePage() {
  const state = useProfile();
  const router = useRouter();
  const s = app.use();
  const locked = useLocked();
  const { friends: friendList } = useFriends();

  useEffect(() => {
    if (state.status === "no-identity") router.replace("/welcome");
    // 每次打開網站，先問「今天身體狀況如何？」
    else if (state.status === "ready" && !feelingAsked()) router.replace("/check");
    else if (state.status === "ready") {
      const pending = takePendingFriend();
      if (pending) router.push(`/join?code=${pending}`);
    }
    // s.dayKey 改變 = 早上 5:00 換天了，要重新問身體狀況
  }, [state.status, router, s.dayKey]);

  if (state.status === "error") {
    return (
      <PageShell>
        <PageTitle title="連不上網站" subtitle={state.message} />
        <BigButton onClick={state.reload}>再試一次</BigButton>
      </PageShell>
    );
  }
  if (state.status !== "ready") return <Loading />;

  const resting = locked;
  const limitReached = reachedDailyLimit(s);
  const friends: Friend[] = friendList ?? [];
  const onlineFriends = friends.filter((f) => f.status === "online");
  const startMatch = (kind: "direct" | "random", friend?: Friend) => {
    unlockSound();
    ui.set({ gate: { kind, friend } });
  };

  return (
    <PageShell demo wide>
      <PageTitle title={`${state.profile.nickname}，您好`} subtitle={resting ? "請好好休息。" : "今天也一起動一動吧。"} />

      {resting && (
        <Card tone="warn">
          <p className="text-[28px] font-bold">今天先休息</p>
          <p className="text-[24px]">
            您身體不太舒服，所以不能連線，要到 <ResetTime /> 才能再連線。還是可以看好友和排行榜。
          </p>
        </Card>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-8">
          <BigButton size="main" fullWidth disabled={resting} onClick={() => startMatch("random")}>
            隨機配對
          </BigButton>
          {limitReached && !resting && (
            <p className="text-[24px] text-muted">今天已經運動 {MAX_MATCHES_PER_DAY} 場了，<ResetTime /> 之後再來吧。</p>
          )}

          <Card>
            <h2 className="mb-4 text-[32px] font-bold">我的好友</h2>
            {friendList === null && <p className="text-[24px] text-muted">載入中…</p>}
            {friendList?.length === 0 && (
              <p className="text-[24px] text-muted">還沒有好友。按下面的「加好友」，輸入朋友的好友碼。</p>
            )}
            <ul className="flex flex-col divide-y-2 divide-line">
              {friends.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-4">
                    <span className="text-[28px] font-bold">{f.nickname}</span>
                    <StatusTag status={f.status} />
                  </div>
                  {f.status === "online" && (
                    <BigButton variant="friend" disabled={resting} onClick={() => startMatch("direct", f)}>
                      邀請
                    </BigButton>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <BigButton href="/friends/add" variant="friend" fullWidth>
              加好友
            </BigButton>
            <BigButton href="/ranking" variant="secondary" fullWidth>
              排行榜
            </BigButton>
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <Card>
            <h2 className="mb-4 text-[32px] font-bold">我的紀錄</h2>
            <div className="flex flex-col gap-4">
              <Stat label="連續運動" value={s.streak} unit="天" />
              <Stat label="本週得分" value={s.weekScore} unit="分" />
              <Stat label="今天已運動" value={`${s.matchesToday} / ${MAX_MATCHES_PER_DAY}`} unit="場" />
            </div>
          </Card>
          <Card>
            <h2 className="mb-2 text-[32px] font-bold">我的徽章</h2>
            {s.badges.length === 0 ? (
              <p className="text-[24px] text-muted">還沒有徽章，完成一場運動就會有第一個！</p>
            ) : (
              <ul className="flex flex-col gap-2 text-[24px]">
                {s.badges.map((b) => (
                  <li key={b} className="font-bold text-accent">
                    ★ {BADGES[b]?.name ?? b}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <div className="flex flex-col gap-4">
            <BigButton href="/me" variant="secondary" fullWidth>
              我的好友碼
            </BigButton>
            <BigButton href="/settings" variant="secondary" fullWidth>
              設定
            </BigButton>
          </div>
          <Card className="border-dashed">
            <h2 className="mb-2 text-[24px] font-bold text-muted">示範工具</h2>
            <div className="flex flex-col gap-3">
              <BigButton
                fullWidth
                variant="secondary"
                disabled={resting || onlineFriends.length === 0}
                onClick={() => {
                  unlockSound();
                  ui.set({ incomingInvite: onlineFriends[0] });
                }}
              >
                模擬收到邀請
              </BigButton>
              <BigButton
                fullWidth
                variant="secondary"
                onClick={() => {
                  app.reset();
                  window.sessionStorage.clear();
                  router.push("/check");
                }}
              >
                重設今天的示範資料
              </BigButton>
            </div>
          </Card>
        </aside>
      </div>
    </PageShell>
  );
}
