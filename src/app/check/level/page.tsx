"use client";

import { useState } from "react";
import { BigButton } from "@/components/ui/BigButton";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { PageTitle } from "@/components/ui/PageTitle";
import { LEVEL_QUESTIONS, computeLevel } from "@/data/checkQuestions";
import { LEVEL_NAME } from "@/data/moves";
import { app } from "@/lib/appState";

const LEVEL_NOTE = {
  1: "今天做坐在椅子上的動作，安全又輕鬆。",
  2: "今天可以做坐姿，和手扶椅背的站姿動作。",
  3: "今天可以做所有動作，包含平衡動作。",
} as const;

/** 動作等級評估：3 題，決定今天能做哪些動作 */
export default function LevelPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<("yes" | "no")[]>([]);

  if (step >= LEVEL_QUESTIONS.length) {
    const level = computeLevel(answers);
    return (
      <PageShell>
        <PageTitle title={`今天的運動等級：第 ${level} 級`} subtitle={LEVEL_NAME[level]} />
        <Card tone="primary">
          <p className="text-[28px]">{LEVEL_NOTE[level]}</p>
        </Card>
        <BigButton
          href="/"
          size="main"
          fullWidth
          onClick={() => app.set({ level })}
        >
          好，進首頁
        </BigButton>
      </PageShell>
    );
  }

  const q = LEVEL_QUESTIONS[step];
  const pick = (a: "yes" | "no") => {
    setAnswers([...answers, a]);
    setStep(step + 1);
  };
  return (
    <PageShell>
      <p className="text-[24px] text-muted">
        第 {step + 1} 題 / 共 {LEVEL_QUESTIONS.length} 題
      </p>
      <PageTitle title={q.text} />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <BigButton size="main" fullWidth onClick={() => pick("yes")}>
          {q.yes}
        </BigButton>
        <BigButton size="main" variant="secondary" fullWidth onClick={() => pick("no")}>
          {q.no}
        </BigButton>
      </div>
    </PageShell>
  );
}
