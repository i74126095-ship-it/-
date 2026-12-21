"use client";

// 兩台裝置直接視訊（WebRTC）。影像與聲音直接在兩台之間傳，不經過我們的伺服器，不錄影、不儲存。
// Supabase Realtime 只負責「牽線」：交換連線資訊（offer / answer / ICE）。
// 規則：player_a（發出邀請的人）負責發起連線；任一方重新整理時，會重新牽線。
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { authedPost } from "@/lib/api";
import { getSupabase } from "@/lib/supabase/client";

export type CallStatus = "joining" | "waiting" | "connected" | "ended" | "camera_denied" | "no_route" | "error";

// 免費的公開 STUN 伺服器：幫兩台裝置找到彼此的網路位置
const STUN_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
];

type Signal =
  | { type: "hello"; from: string }
  | { type: "hello-ack"; from: string }
  | { type: "offer"; from: string; sdp: RTCSessionDescriptionInit }
  | { type: "answer"; from: string; sdp: RTCSessionDescriptionInit }
  | { type: "ice"; from: string; candidate: RTCIceCandidateInit }
  | { type: "bye"; from: string }
  | { type: "end"; from: string };

export function useVideoCall(matchId: string | null) {
  const [status, setStatus] = useState<CallStatus>("joining");
  const [local, setLocal] = useState<MediaStream | null>(null);
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [partner, setPartner] = useState("");
  const endRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!matchId || !supabase) return;
    let gone = false;
    let ended = false; // 對方按了「離開房間」：這場結束，不再重新牽線
    let media: MediaStream | null = null;
    let pc: RTCPeerConnection | null = null;
    let channel: RealtimeChannel | null = null;
    let me = "";
    let isCaller = false;
    let pending: RTCIceCandidateInit[] = [];
    let noRouteTimer: ReturnType<typeof setTimeout> | null = null;
    let iceServers: RTCIceServer[] = STUN_SERVERS;
    // 網址加 ?relay=1：強制只走轉接伺服器（測試用）
    const relayOnly = new URLSearchParams(window.location.search).get("relay") === "1";

    const send = (msg: Signal) => void channel?.send({ type: "broadcast", event: "signal", payload: msg });

    // 每次重新牽線都用一條新的連線，避免舊狀態卡住
    const newPeer = () => {
      pc?.close();
      pending = [];
      setRemote(null);
      const p = new RTCPeerConnection({ iceServers, iceTransportPolicy: relayOnly ? "relay" : "all" });
      media?.getTracks().forEach((t) => {
        const sender = p.addTrack(t, media!);
        // 影像最多約 500 kbps：長輩運動看得清楚就好，也省下轉接伺服器的免費流量
        if (t.kind === "video") {
          const params = sender.getParameters();
          params.encodings = [{ ...(params.encodings?.[0] ?? {}), maxBitrate: 500_000 }];
          void sender.setParameters(params).catch(() => {});
        }
      });
      p.ontrack = (e) => !gone && setRemote(e.streams[0] ?? new MediaStream([e.track]));
      p.onicecandidate = (e) => e.candidate && send({ type: "ice", from: me, candidate: e.candidate.toJSON() });
      p.onconnectionstatechange = () => {
        if (gone || pc !== p) return;
        if (p.connectionState === "connected") {
          if (noRouteTimer) clearTimeout(noRouteTimer);
          setStatus("connected");
        } else if (p.connectionState === "failed") setStatus("no_route");
        else if (p.connectionState === "disconnected") setStatus("waiting");
      };
      pc = p;
      // 25 秒還連不上，多半是網路擋住了直接連線
      if (noRouteTimer) clearTimeout(noRouteTimer);
      noRouteTimer = setTimeout(() => {
        if (!gone && pc === p && p.connectionState !== "connected") setStatus("no_route");
      }, 25_000);
      return p;
    };

    const call = async () => {
      const p = newPeer();
      const offer = await p.createOffer();
      await p.setLocalDescription(offer);
      send({ type: "offer", from: me, sdp: offer });
    };

    const flushIce = async () => {
      for (const c of pending) await pc?.addIceCandidate(c).catch(() => {});
      pending = [];
    };

    const onSignal = async (msg: Signal) => {
      if (gone || ended || msg.from === me) return;
      try {
        switch (msg.type) {
          case "hello":
            if (isCaller) await call();
            else send({ type: "hello-ack", from: me });
            break;
          case "hello-ack":
            if (isCaller) await call();
            break;
          case "offer": {
            const p = newPeer();
            await p.setRemoteDescription(msg.sdp);
            const answer = await p.createAnswer();
            await p.setLocalDescription(answer);
            send({ type: "answer", from: me, sdp: answer });
            await flushIce();
            break;
          }
          case "answer":
            if (pc && pc.signalingState === "have-local-offer") {
              await pc.setRemoteDescription(msg.sdp);
              await flushIce();
            }
            break;
          case "ice":
            if (pc?.remoteDescription) await pc.addIceCandidate(msg.candidate).catch(() => {});
            else pending.push(msg.candidate);
            break;
          case "bye":
            setRemote(null);
            setStatus("waiting");
            break;
          case "end":
            ended = true;
            setRemote(null);
            setStatus("ended");
            pc?.close();
            break;
        }
      } catch (e) {
        console.error("signal failed", msg.type, e);
      }
    };

    (async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        me = sessionData.session?.user.id ?? "";
        const { data: match } = await supabase
          .from("matches")
          .select("id, player_a, player_b, status")
          .eq("id", matchId)
          .maybeSingle();
        if (gone) return;
        if (!me || !match) return setStatus("error");
        if (match.status !== "active") return setStatus("ended");
        isCaller = match.player_a === me;
        const partnerId = isCaller ? match.player_b : match.player_a;
        const { data: p } = await supabase.from("profiles").select("nickname").eq("id", partnerId).maybeSingle();
        if (p && !gone) setPartner(p.nickname as string);

        // 不同網路時用的轉接伺服器（拿不到就只用直連）
        try {
          const t = await authedPost<{ iceServers: RTCIceServer[] }>("/api/turn", {});
          if (t.ok && t.data.iceServers?.length) iceServers = [...STUN_SERVERS, ...t.data.iceServers];
        } catch {
          /* 只用直連 */
        }

        try {
          media = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
            audio: { echoCancellation: true, noiseSuppression: true },
          });
        } catch (e) {
          console.error(e);
          if (!gone) setStatus("camera_denied");
          return;
        }
        if (gone) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        // 自己的畫面只要影像（聲音不播，避免回音）
        setLocal(new MediaStream(media.getVideoTracks()));
        setStatus("waiting");

        channel = supabase.channel(`match-${matchId}`, { config: { broadcast: { self: false } } });
        channel.on("broadcast", { event: "signal" }, ({ payload }) => void onSignal(payload as Signal));
        channel.subscribe((s) => {
          if (s === "SUBSCRIBED") send({ type: "hello", from: me });
        });
      } catch (e) {
        console.error(e);
        if (!gone) setStatus("error");
      }
    })();

    endRef.current = () => send({ type: "end", from: me });
    const onLeave = () => send({ type: "bye", from: me });
    window.addEventListener("pagehide", onLeave);

    return () => {
      gone = true;
      endRef.current = null;
      window.removeEventListener("pagehide", onLeave);
      onLeave();
      if (noRouteTimer) clearTimeout(noRouteTimer);
      pc?.close();
      media?.getTracks().forEach((t) => t.stop());
      if (channel) void supabase.removeChannel(channel);
    };
  }, [matchId]);

  /** 結束這場：告訴對方，並在資料庫標記結束 */
  const hangUp = useCallback(async () => {
    endRef.current?.();
    if (matchId) await endMatch(matchId);
  }, [matchId]);

  return { status, local, remote, partner, hangUp };
}

/** 在資料庫標記這場結束 */
export async function endMatch(matchId: string) {
  try {
    await authedPost("/api/match/end", { matchId });
  } catch {
    /* 沒標記到也沒關係 */
  }
}
