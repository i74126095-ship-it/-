// 對應 supabase/schema.sql 的資料表

export type Profile = {
  id: string;
  nickname: string;
  friend_code: string;
  created_at: string;
};

// 好友列表上的狀態（Realtime Presence 使用）
export type PresenceStatus = "online" | "in_match" | "resting" | "offline";
