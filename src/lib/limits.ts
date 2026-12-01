// 運動量與等待時間的上限。要調整數字只要改這一個檔案。

/** 每天最多幾場 */
export const MAX_MATCHES_PER_DAY = 2;
/** 兩場之間要休息幾分鐘（從上一場結束算起） */
export const REST_BETWEEN_MATCHES_MIN = 5;
/** 每一下動作最多幾次機會（含第一次） */
export const MAX_ATTEMPTS_PER_REP = 3;
/** 同一天按「不舒服」幾次後自動進入休息模式 */
export const MAX_DISCOMFORT_PRESSES_PER_DAY = 2;
/** 一回合最長幾秒 */
export const ROUND_MAX_SECONDS = 120;
/** 邀請等待幾秒 */
export const INVITE_TIMEOUT_SECONDS = 30;

/** 每回合次數範圍 [最少, 最多]，依今日等級決定 */
export const REPS_RANGE = {
  level1: [3, 20],
  level2: [3, 12],
  level3: [3, 12],
  /** 計時類動作（單腳站、前後腳站） */
  timed: [1, 5],
} as const;
