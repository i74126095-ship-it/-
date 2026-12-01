# Supabase 設定（階段 1）

1. 到 supabase.com 建立一個專案（免費方案即可）。
2. **建立資料表**：後台左邊選 **SQL Editor** → **New query** → 把 `supabase/schema.sql` 整份貼上 → **Run**。
   看到 Success 就完成；可以重複執行。
3. **開啟匿名登入**：後台 **Authentication** 的登入設定（Sign In / Providers）裡，打開 **Allow anonymous sign-ins**。
4. **取得連線資料**：後台 **Project Settings** → **API**，複製 **Project URL** 和 **anon public key**。
5. 本機：把 `.env.example` 複製成 `.env.local`，填入上面兩個值：
   ```
   NEXT_PUBLIC_SUPABASE_URL=（Project URL）
   NEXT_PUBLIC_SUPABASE_ANON_KEY=（anon public key）
   ```
   `SUPABASE_SERVICE_ROLE_KEY` 與 `DAILY_API_KEY` 階段 3 才會用到，現在不用填。
6. `npm run dev`，用瀏覽器開 http://localhost:3000 。

> `.env.local` 已被 `.gitignore` 擋住，不會被提交。`SUPABASE_SERVICE_ROLE_KEY` 絕對不要放進前端或提交到 git。
