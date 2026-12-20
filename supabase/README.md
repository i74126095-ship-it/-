# Supabase 設定

1. 到 supabase.com 建立一個專案（免費方案即可）。
2. **建立資料表**：後台左邊選 **SQL Editor** → **New query** → 把 `supabase/schema.sql` 整份貼上 → **Run**。
   看到 Success 就完成；可以重複執行。出現「destructive operations」警告時按確認即可（只會重建權限規則，不會刪資料）。
3. **取得連線資料**：後台 **Project Settings** → **API Keys**，複製 **Publishable key**（`sb_publishable_` 開頭）和 **Secret key**（`sb_secret_` 開頭）。
4. 本機：把 `.env.example` 複製成 `.env.local`，填入：
   ```
   NEXT_PUBLIC_SUPABASE_URL=（Project URL）
   NEXT_PUBLIC_SUPABASE_ANON_KEY=（Publishable key）
   SUPABASE_SERVICE_ROLE_KEY=（Secret key）
   ```
5. Vercel：專案 **Settings → Environment Variables** 加上同樣三個值，再重新部署。
6. `npm run dev`，用瀏覽器開 http://localhost:3000 。

## 身分與登入怎麼運作

- 不用匿名登入，也不收 Email、電話、密碼。註冊時伺服器（`/api/register`）用一個收不到信的內部信箱建立帳號，
  再發一張一次性登入憑證給瀏覽器；瀏覽器用 `verifyOtp` 換成登入狀態。不會寄出任何信。
- 換裝置：原本的裝置呼叫 `/api/pair/create` 產生 6 位數臨時密碼（10 分鐘、一次有效、只存雜湊）；
  新裝置呼叫 `/api/pair/redeem`，對了就拿到同一個人的登入憑證。同一個網路 1 分鐘內輸錯 5 次要等。
- 原本的裝置不會被登出，所以同一個人可以多台裝置同時登入。

> `.env.local` 已被 `.gitignore` 擋住，不會被提交。`SUPABASE_SERVICE_ROLE_KEY` 只在伺服器端使用，絕對不要放進前端或提交到 git。
