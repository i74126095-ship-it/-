"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MovePicker } from "@/components/match/MovePicker";
import { ResetTime } from "@/components/ResetTime";
import { MovePicture } from "@/components/match/MovePicture";
import { BigButton } from "@/components/ui/BigButton";
import { CameraView } from "@/components/ui/CameraView";
import { RemoteView } from "@/components/ui/RemoteView";
import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { MOVES, getMove, type Level } from "@/data/moves";
import { app, getMatchContext, lockUntilNextReset } from "@/lib/appState";
import {
  type GameState,
  TOTAL_ROUNDS,
  initGame,
  reduce,
  shouldRestToday,
  totals,
} from "@/lib/gameMachine";
import { MAX_ATTEMPTS_PER_REP } from "@/lib/limits";
import { finishMatch } from "@/lib/finishMatch";
import { play } from "@/lib/sound";
import { useMounted } from "@/lib/useMounted";
import { useCamera } from "@/lib/useCamera";
import { useVideoCall, type CallStatus } from "@/lib/useVideoCall";
import { repsRange } from "@/components/match/MovePicker";

const STICKERS = ["好棒！", "加油！", "讚啦", "休息一下"];
const mmss = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export function MatchRoom() {
  const mounted = useMounted();
  if (!mounted) return <Loading text="正在進入房間…" />;
  return <Room />;
}

const CALL_TEXT: Record<CallStatus, string> = {
  joining: "正在連線…",
  waiting: "等朋友進來…",
  connected: "",
  ended: "這場已經結束了",
  camera_denied: "鏡頭或麥克風被擋住了，請允許後重新整理",
  no_route: "連不到朋友的裝置。請兩邊都換一個網路（例如手機熱點）再試",
  error: "連線不順，請重新整理再試一次",
};

function Room() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const real = id !== "demo";
  const call = useVideoCall(real ? id : null);
  const [{ partner: savedPartner, iInvited }] = useState(getMatchContext);
  const partner = (real && call.partner) || savedPartner;
  const [g, dispatch] = useReducer(reduce, iInvited, initGame);
  const [viewMe, setViewMe] = useState(true); // 示範：看我的畫面，或看對方的畫面
  const [sticker, setSticker] = useState("");
  const [lock, setLock] = useState(false);
  const cam = useCamera();
  const level = (app.use().level || 1) as Level;
  const dailyPresses = app.use().discomfortToday;

  // 目前這個畫面的人，是出題（判斷）方，還是做動作方
  const iAmJudge = viewMe ? g.pickerIsMe : !g.pickerIsMe;
  const otherName = viewMe ? partner : "我";
  const selfName = viewMe ? "我" : partner;
  const performerLevel: Level = g.pickerIsMe ? 3 : level; // 示範：對方當作可以做所有動作

  useEffect(() => {
    if (!real) void cam.start(); // 真的對戰由視訊通話開鏡頭
    // 只在進入房間時開鏡頭
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 計時：每秒一次；暫停時不走
  useEffect(() => {
    if (g.paused || !["greet", "countdown", "perform", "roundEnd", "rest"].includes(g.phase)) return;
    const t = setInterval(() => dispatch({ type: "TICK" }), 1000);
    return () => clearInterval(t);
  }, [g.phase, g.paused]);

  // 提示音：輪到您出題、得分、回合結束
  const prevScore = useRef(0);
  useEffect(() => {
    if (g.score > prevScore.current) play("score");
    prevScore.current = g.score;
  }, [g.score]);
  useEffect(() => {
    if (g.phase === "roundEnd") play("roundEnd");
    if (g.phase === "pick" && g.pickerIsMe) play("turn");
  }, [g.phase, g.pickerIsMe]);

  // 結算：更新紀錄，並把結果交給結算頁（只做一次）
  const finished = useRef(false);
  useEffect(() => {
    if (g.phase !== "summary" || finished.current) return;
    finished.current = true;
    finishMatch(g.rounds, partner, g.stoppedToday);
    if (real) void call.hangUp();
    router.push(`/match/${id}/summary`);
  }, [g.phase, g.rounds, g.stoppedToday, partner, router, real, id, call]);

  const move = g.moveId ? getMove(g.moveId) : undefined;
  const score = totals(g.rounds);
  const pause = () => {
    dispatch({ type: "DISCOMFORT" });
    app.set((s) => ({ discomfortToday: s.discomfortToday + 1 }));
  };
  const plus = () => {
    if (lock) return;
    setLock(true);
    dispatch({ type: "PLUS" });
    setTimeout(() => setLock(false), 1000); // 按完 1 秒內不能再按
  };
  const retry = () => {
    const tips = move?.tips ?? ["再試一次。"];
    dispatch({ type: "RETRY", hint: tips[Math.floor(Math.random() * tips.length)] });
  };
  const demoPick = () => {
    const pool = MOVES.filter((m) => m.level <= performerLevel);
    const m = pool[Math.floor(Math.random() * pool.length)];
    const [lo] = repsRange(m);
    dispatch({ type: "PICK", moveId: m.id, target: m.timed ? 3 : Math.max(lo, 5) });
  };

  const pickWide = g.phase === "pick" && iAmJudge;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-4 px-4 pt-4">
      {/* 示範用：切換看誰的畫面 */}
      {!real && (
        <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-dashed border-line bg-card px-4 py-2">
        <p className="text-[24px] font-bold text-muted">示範：現在看的是</p>
        <div className="flex flex-wrap gap-3">
          <BigButton variant={viewMe ? "primary" : "secondary"} onClick={() => setViewMe(true)}>
            我的畫面
          </BigButton>
          <BigButton variant={!viewMe ? "primary" : "secondary"} onClick={() => setViewMe(false)}>
            {partner}的畫面
          </BigButton>
          <BigButton variant="secondary" href="/">
            離開房間
          </BigButton>
        </div>
      </div>

        </>
      )}
      {real && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[24px] font-bold">{call.status === "connected" ? `和 ${partner} 連線中` : CALL_TEXT[call.status]}</p>
          <BigButton
            variant="secondary"
            onClick={async () => {
              await call.hangUp();
              router.push("/");
            }}
          >
            離開房間
          </BigButton>
        </div>
      )}

      <ScoreBar g={g} me={score.me} partner={score.partner} partnerName={partner} />

      <div className={`grid gap-4 ${pickWide ? "" : "lg:grid-cols-[3fr_2fr]"}`}>
        <div
          className={`relative w-full overflow-hidden rounded-3xl bg-[#18261f] ${pickWide ? "h-36" : "aspect-video min-h-[260px]"}`}
        >
          {real && call.remote && call.status === "connected" ? (
            <RemoteView stream={call.remote} className="absolute inset-0 h-full w-full" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1 text-white">
              <p className="text-[32px] font-bold">{otherName}</p>
              <p className="text-[24px] opacity-80">{real ? CALL_TEXT[call.status] || "對方沒有開鏡頭" : "對方的畫面（示範）"}</p>
            </div>
          )}
          <div className="absolute bottom-3 right-3 h-[120px] w-[160px] overflow-hidden rounded-2xl border-[3px] border-white bg-black">
            {real && call.local ? (
              <CameraView stream={call.local} className="h-full w-full" />
            ) : !real && viewMe && cam.status === "on" ? (
              <CameraView stream={cam.stream} className="h-full w-full" />
            ) : (
              <p className="flex h-full items-center justify-center px-2 text-center text-[24px] text-white">{selfName}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <SidePanel
            g={g}
            iAmJudge={iAmJudge}
            otherName={otherName}
            performerLevel={performerLevel}
            partner={partner}
            lock={lock}
            dispatch={dispatch}
            onPlus={plus}
            onRetry={retry}
            onDemoPick={demoPick}
          />
        </div>
      </div>

      {/* 固定在畫面底部，「不舒服」隨時按得到 */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-auto bg-bg px-4 pb-2 pt-2">
       <div className="flex flex-wrap items-center gap-3 rounded-3xl border-[3px] border-line bg-card p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
        <BigButton variant="danger" size="main" onClick={pause}>
          不舒服
        </BigButton>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
          {STICKERS.map((s) => (
            <BigButton key={s} variant="friend" onClick={() => setSticker(s)}>
              {s}
            </BigButton>
          ))}
        </div>
        {sticker && (
          <p className="w-full text-[24px] font-bold text-friend" role="status">
            您送出了：{sticker}
          </p>
        )}
       </div>
      </div>

      {g.paused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="先休息"
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg/95 p-6"
        >
          <div className="flex w-full max-w-2xl flex-col items-center gap-6 rounded-3xl border-[3px] border-danger bg-card p-10 text-center">
            <p className="text-[40px] font-bold leading-tight">請先坐下休息</p>
            <p className="text-[28px]">計時已經暫停，不用急。</p>
            {shouldRestToday(dailyPresses) ? (
              <p className="text-[28px] font-bold text-danger">今天已經按了 2 次「不舒服」，建議今天先休息。</p>
            ) : (
              <BigButton size="main" fullWidth onClick={() => dispatch({ type: "RESUME" })}>
                我好了，繼續
              </BigButton>
            )}
            <BigButton
              variant={shouldRestToday(dailyPresses) ? "danger" : "secondary"}
              size={shouldRestToday(dailyPresses) ? "main" : "normal"}
              fullWidth
              onClick={() => {
                // 結束今天的運動：回首頁後連線功能關閉，到隔天早上 5:00 才恢復
                lockUntilNextReset();
                dispatch({ type: "END_DAY" });
              }}
            >
              結束今天的運動
            </BigButton>
            <p className="text-[24px] text-muted">
              按「結束今天的運動」會回到首頁，要到 <ResetTime /> 才能再連線。
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

function ScoreBar({ g, me, partner, partnerName }: { g: GameState; me: number; partner: number; partnerName: string }) {
  const item = "flex items-baseline gap-2";
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-3xl border-[3px] border-line bg-card px-4 py-2 text-[24px] sm:grid-cols-4">
      <p className={item}>
        <span className="text-muted">回合</span>
        <span className="text-[32px] font-bold">
          {g.roundNo} / {TOTAL_ROUNDS}
        </span>
      </p>
      <p className={item}>
        <span className="text-muted">我</span>
        <span className="text-[32px] font-bold text-primary">{me} 分</span>
      </p>
      <p className={item}>
        <span className="text-muted">{partnerName}</span>
        <span className="text-[32px] font-bold text-friend">{partner} 分</span>
      </p>
      <p className={item}>
        <span className="text-muted">{g.phase === "perform" ? "剩下" : "狀態"}</span>
        <span className="text-[32px] font-bold" role="timer">
          {g.phase === "perform" ? mmss(g.secondsLeft) : PHASE_NAME[g.phase]}
        </span>
      </p>
    </div>
  );
}

const PHASE_NAME: Record<GameState["phase"], string> = {
  greet: "打招呼",
  pick: "選題中",
  countdown: "準備",
  perform: "運動中",
  roundEnd: "本回合結算",
  rest: "休息",
  summary: "結算",
};

function Dots({ chances }: { chances: number }) {
  return (
    <span aria-hidden="true" className="text-[28px] tracking-widest text-accent">
      {"●".repeat(chances)}
      {"○".repeat(MAX_ATTEMPTS_PER_REP - chances)}
    </span>
  );
}

/** 計時類動作：每一下撐 10 秒的倒數 */
function HoldTimer() {
  const [n, setN] = useState(10);
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex items-center gap-4">
      <div className="flex h-24 w-24 items-center justify-center rounded-full border-[6px] border-primary text-[40px] font-bold text-primary" role="timer">
        {n}
      </div>
      <p className="text-[24px]">{n > 0 ? "請站穩，撐到 0" : "時間到，請朋友判斷"}</p>
    </div>
  );
}

type PanelProps = {
  g: GameState;
  iAmJudge: boolean;
  otherName: string;
  performerLevel: Level;
  partner: string;
  lock: boolean;
  dispatch: (a: Parameters<typeof reduce>[1]) => void;
  onPlus: () => void;
  onRetry: () => void;
  onDemoPick: () => void;
};

function SidePanel({ g, iAmJudge, otherName, performerLevel, partner, lock, dispatch, onPlus, onRetry, onDemoPick }: PanelProps) {
  const move = g.moveId ? getMove(g.moveId) : undefined;

  switch (g.phase) {
    case "greet":
      return (
        <Card tone="primary">
          <p className="text-[32px] font-bold">打個招呼吧！</p>
          <p className="text-[28px]" role="timer">
            {g.secondsLeft} 秒後開始
          </p>
          <div className="mt-4">
            <BigButton variant="secondary" onClick={() => dispatch({ type: "NEXT" })}>
              直接開始（示範）
            </BigButton>
          </div>
        </Card>
      );
    case "pick":
      if (iAmJudge) {
        return <MovePicker key={g.roundNo} maxLevel={performerLevel} partnerName={otherName === "我" ? "自己" : otherName} onPick={(moveId, target) => dispatch({ type: "PICK", moveId, target })} />;
      }
      return (
        <Card>
          <p className="text-[32px] font-bold">{otherName}正在幫您選題…</p>
          <p className="mb-4 text-[24px] text-muted">請稍等一下。</p>
          <BigButton variant="secondary" onClick={onDemoPick}>
            示範：模擬對方選題
          </BigButton>
        </Card>
      );
    case "countdown":
      return (
        <Card tone="primary">
          <p className="text-[24px] text-muted">準備開始</p>
          <p className="text-center text-[72px] font-bold text-primary" role="timer">
            {g.secondsLeft}
          </p>
          {move && (
            <>
              <p className="text-[32px] font-bold">{move.name}</p>
              <p className="text-[24px]">{move.demoText}</p>
            </>
          )}
        </Card>
      );
    case "perform":
      if (!move) return null;
      return iAmJudge ? (
        <Card tone="primary" className="!p-4">
          <p className="text-[32px] font-bold leading-tight">{move.name}</p>
          <p className="text-[24px]">
            <span className="font-bold">給分標準：</span>
            {move.rule}
          </p>
          <p className="mt-2 text-[24px]">
            第 {g.rep + 1} / {g.target} 下　已得 <span className="font-bold text-primary">{g.score}</span> 分
          </p>
          <p className="text-[24px]">
            {g.chances > 1 ? (
              <>
                這一下還有 {g.chances} 次機會 <Dots chances={g.chances} />
              </>
            ) : (
              <span className="font-bold text-accent">3 次機會用完了</span>
            )}
          </p>
          {move.timed && <div className="my-2"><HoldTimer key={`${g.rep}-${g.chances}`} /></div>}
          <div className="mt-3 flex flex-col gap-3">
            <BigButton size="main" fullWidth disabled={lock || g.paused} onClick={onPlus}>
              {lock ? "請稍等…" : "做到了 +1"}
            </BigButton>
            {g.chances > 1 ? (
              <BigButton variant="accent" fullWidth disabled={g.paused} onClick={onRetry}>
                再試一次（這一下還有 {g.chances} 次機會）
              </BigButton>
            ) : (
              <BigButton variant="accent" fullWidth disabled={g.paused} onClick={() => dispatch({ type: "SKIP_REP" })}>
                這一下跳過
              </BigButton>
            )}
          </div>
        </Card>
      ) : (
        <Card tone="primary">
          <div className="flex gap-4">
            <MovePicture move={move} size={120} />
            <div>
              <p className="text-[32px] font-bold">{move.name}</p>
              <p className="text-[24px]">{move.demoText}</p>
            </div>
          </div>
          <p className="mt-3 text-[28px]">
            第 {g.rep + 1} / {g.target} 下　已得 <span className="font-bold text-primary">{g.score}</span> 分
          </p>
          <p className="text-[24px]">
            這一下還有 {g.chances} 次機會 <Dots chances={g.chances} />
          </p>
          {g.hint && (
            <p className="mt-3 rounded-2xl border-[3px] border-accent p-3 text-[28px] font-bold text-accent" role="status">
              提示：{g.hint}
            </p>
          )}
          {move.timed && <div className="mt-3"><HoldTimer key={`${g.rep}-${g.chances}`} /></div>}
          <div className="mt-4">
            <BigButton variant="secondary" fullWidth disabled={g.paused} onClick={() => dispatch({ type: "DONE_EARLY" })}>
              我做完了
            </BigButton>
          </div>
        </Card>
      );
    case "roundEnd": {
      const r = g.rounds[g.rounds.length - 1];
      return (
        <Card tone="primary">
          <p className="text-[32px] font-bold">本回合結算</p>
          <p className="text-[28px]">
            {r?.pickerIsMe ? partner : "我"}得了 <span className="font-bold text-primary">{r?.score}</span> / {r?.target} 分
            {r && r.skipped > 0 ? `（跳過 ${r.skipped} 下）` : ""}
          </p>
          <div className="mt-4">
            <BigButton variant="secondary" onClick={() => dispatch({ type: "NEXT" })}>
              繼續
            </BigButton>
          </div>
        </Card>
      );
    }
    case "rest":
      return (
        <Card tone="primary">
          <p className="text-[32px] font-bold">休息一下</p>
          <p className="text-center text-[72px] font-bold text-primary" role="timer">
            {g.secondsLeft}
          </p>
          <p className="text-[24px]">喝口水。下面可以送鼓勵貼圖給對方。</p>
          <div className="mt-4">
            <BigButton variant="secondary" onClick={() => dispatch({ type: "NEXT" })}>
              跳過休息（示範）
            </BigButton>
          </div>
        </Card>
      );
    default:
      return null;
  }
}
