// 臨時密碼的規則（瀏覽器端和伺服器端共用）

/** 臨時密碼有效多久 */
export const PAIR_VALID_MS = 10 * 60 * 1000;
/** 1 分鐘內最多輸入錯幾次 */
export const PAIR_MAX_WRONG_PER_MIN = 5;
