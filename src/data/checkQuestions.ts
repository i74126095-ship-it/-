// 動作等級評估（登入總評估選「還可以」後，當天第一次問）
export type LevelQuestion = {
  id: string;
  text: string;
  yes: string;
  no: string;
  /** 選哪個答案時，今日最高等級被限制到 cap */
  capWhen: "yes" | "no";
  cap: 1 | 2;
};

export const LEVEL_QUESTIONS: LevelQuestion[] = [
  { id: "pain", text: "膝蓋、腰或肩膀有疼痛嗎？", yes: "有", no: "沒有", capWhen: "yes", cap: 1 },
  { id: "unsteady", text: "站著的時候，會覺得腳不太穩嗎？", yes: "會", no: "不會", capWhen: "yes", cap: 1 },
  { id: "balance", text: "不扶東西，能單腳站 5 秒嗎？", yes: "可以", no: "不能", capWhen: "no", cap: 2 },
];

/** 依答案算出今日最高等級（1 坐姿、2 扶椅站姿、3 平衡） */
export function computeLevel(answers: ("yes" | "no")[]): 1 | 2 | 3 {
  let level: 1 | 2 | 3 = 3;
  LEVEL_QUESTIONS.forEach((q, i) => {
    if (answers[i] === q.capWhen) level = Math.min(level, q.cap) as 1 | 2 | 3;
  });
  return level;
}
