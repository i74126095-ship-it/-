-- 長輩雙人連線運動網站：資料表與權限（RLS）
-- 執行位置：Supabase 後台 → SQL Editor → New query → 貼上整份 → Run。
-- 可以重複執行（已存在的表不會被覆蓋）。

-- ───────────────────────── 資料表 ─────────────────────────

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(btrim(nickname)) between 1 and 12),
  friend_code char(6) not null unique check (friend_code ~ '^[0-9]{6}$'),
  created_at  timestamptz not null default now()
);

-- 雙向各存一筆：A 加 B 時，(A,B) 與 (B,A) 都會寫入
create table if not exists public.friendships (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  friend_id  uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index if not exists friendships_friend_id_idx on public.friendships (friend_id);

create table if not exists public.invitations (
  id         uuid primary key default gen_random_uuid(),
  from_user  uuid not null references public.profiles (id) on delete cascade,
  to_user    uuid not null references public.profiles (id) on delete cascade,
  mode       text not null check (mode in ('random', 'direct')),
  status     text not null default 'pending'
             check (status in ('pending', 'accepted', 'declined', 'expired', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 seconds',
  check (from_user <> to_user)
);
create index if not exists invitations_to_user_idx on public.invitations (to_user, status);
create index if not exists invitations_from_user_idx on public.invitations (from_user, status);

create table if not exists public.matches (
  id              uuid primary key default gen_random_uuid(),
  daily_room_name text unique,
  player_a        uuid not null references public.profiles (id) on delete cascade,
  player_b        uuid not null references public.profiles (id) on delete cascade,
  status          text not null default 'active' check (status in ('active', 'finished')),
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  check (player_a <> player_b)
);
create index if not exists matches_player_a_idx on public.matches (player_a, started_at);
create index if not exists matches_player_b_idx on public.matches (player_b, started_at);

create table if not exists public.rounds (
  id           uuid primary key default gen_random_uuid(),
  match_id     uuid not null references public.matches (id) on delete cascade,
  round_no     int  not null check (round_no between 1 and 6),
  picker_id    uuid not null references public.profiles (id) on delete cascade,
  performer_id uuid not null references public.profiles (id) on delete cascade,
  move_id      text not null,
  target_count int  not null check (target_count between 1 and 20),
  score        int  not null default 0 check (score >= 0),
  skipped      int  not null default 0 check (skipped >= 0),  -- 3 次機會用完而跳過的次數
  end_reason   text check (end_reason in ('completed', 'timeout', 'done_early', 'stopped')),
  created_at   timestamptz not null default now(),
  unique (match_id, round_no),
  check (picker_id <> performer_id),
  check (score + skipped <= target_count)
);
create index if not exists rounds_performer_idx on public.rounds (performer_id, created_at);

-- 每天一筆：總評估結果與今日等級（max_level：0 = 休息、1 坐姿、2 扶椅站姿、3 平衡）
create table if not exists public.daily_checks (
  user_id          uuid not null references public.profiles (id) on delete cascade,
  check_date       date not null,   -- 台灣日期（早上 5:00 換天，不是午夜）
  feeling          text not null check (feeling in ('ok', 'bad')),
  max_level        int  not null check (max_level between 0 and 3),
  discomfort_count int  not null default 0 check (discomfort_count >= 0),  -- 當天按「不舒服」的次數
  locked_until     timestamptz,     -- 休息到什麼時候：選「不行了」或「結束今天的運動」後，到隔天早上 5:00；沒到之前不能連線
  primary key (user_id, check_date)
);

alter table public.daily_checks add column if not exists locked_until timestamptz;

-- 換裝置用的臨時密碼：6 位數、10 分鐘過期、只能用一次，只存雜湊。
-- 只有伺服器（service role）能讀寫，使用者端完全不能碰（下面不開任何權限）。
create table if not exists public.pair_codes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  code_hash  text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);
create index if not exists pair_codes_active_idx on public.pair_codes (code_hash) where used_at is null;

create table if not exists public.badges (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  badge_id  text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

-- ───────────────────────── 權限 ─────────────────────────
-- 登入後的使用者在資料庫裡的角色是 authenticated；anon（沒登入）一律不能碰。

alter table public.profiles     enable row level security;
alter table public.friendships  enable row level security;
alter table public.invitations  enable row level security;
alter table public.matches      enable row level security;
alter table public.rounds       enable row level security;
alter table public.daily_checks enable row level security;
alter table public.badges       enable row level security;
alter table public.pair_codes   enable row level security;  -- 沒有任何 policy：只有 service role 能用

revoke all on public.profiles, public.friendships, public.invitations, public.matches,
              public.rounds, public.daily_checks, public.badges, public.pair_codes from anon, authenticated;

grant select                         on public.profiles     to authenticated;
grant update (nickname)              on public.profiles     to authenticated;
grant select                         on public.friendships  to authenticated;
grant select, insert                 on public.invitations  to authenticated;
grant update (status)                on public.invitations  to authenticated;
grant select                         on public.matches      to authenticated;
grant select, insert, update         on public.rounds       to authenticated;
grant select, insert, update         on public.daily_checks to authenticated;
grant select                         on public.badges       to authenticated;

-- profiles：只能讀自己和好友的；只能改自己的暱稱（好友碼只能由 create_profile 產生）
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (select 1 from public.friendships f
               where f.user_id = auth.uid() and f.friend_id = profiles.id)
  );
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- friendships：只能看自己的；新增好友一律走伺服器端函式（階段 2 加入，含試號碼次數限制）
drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships for select to authenticated
  using (user_id = auth.uid());

-- invitations：發出者與收到者都能看；只能對好友發出邀請，且一開始一定是 pending
drop policy if exists invitations_select on public.invitations;
create policy invitations_select on public.invitations for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());
drop policy if exists invitations_insert on public.invitations;
create policy invitations_insert on public.invitations for insert to authenticated
  with check (
    from_user = auth.uid()
    and status = 'pending'
    and exists (select 1 from public.friendships f
                where f.user_id = auth.uid() and f.friend_id = to_user)
  );
-- 雙方都只能改 status 欄位；階段 3 會再用伺服器端函式檢查誰能改成哪個狀態
drop policy if exists invitations_update on public.invitations;
create policy invitations_update on public.invitations for update to authenticated
  using (from_user = auth.uid() or to_user = auth.uid())
  with check (from_user = auth.uid() or to_user = auth.uid());

-- matches：只有該場的兩位玩家看得到；建立與結束由伺服器端（service role）處理
drop policy if exists matches_select on public.matches;
create policy matches_select on public.matches for select to authenticated
  using (auth.uid() in (player_a, player_b));

-- rounds：只有該場的兩位玩家能讀、能寫
drop policy if exists rounds_select on public.rounds;
create policy rounds_select on public.rounds for select to authenticated
  using (exists (select 1 from public.matches m
                 where m.id = rounds.match_id and auth.uid() in (m.player_a, m.player_b)));
drop policy if exists rounds_insert on public.rounds;
create policy rounds_insert on public.rounds for insert to authenticated
  with check (exists (select 1 from public.matches m
                      where m.id = rounds.match_id
                        and auth.uid() in (m.player_a, m.player_b)
                        and picker_id in (m.player_a, m.player_b)
                        and performer_id in (m.player_a, m.player_b)));
drop policy if exists rounds_update on public.rounds;
create policy rounds_update on public.rounds for update to authenticated
  using (exists (select 1 from public.matches m
                 where m.id = rounds.match_id and auth.uid() in (m.player_a, m.player_b)))
  with check (exists (select 1 from public.matches m
                      where m.id = rounds.match_id
                        and auth.uid() in (m.player_a, m.player_b)
                        and picker_id in (m.player_a, m.player_b)
                        and performer_id in (m.player_a, m.player_b)));

-- daily_checks：只能讀寫自己的
drop policy if exists daily_checks_select on public.daily_checks;
create policy daily_checks_select on public.daily_checks for select to authenticated
  using (user_id = auth.uid());
drop policy if exists daily_checks_insert on public.daily_checks;
create policy daily_checks_insert on public.daily_checks for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists daily_checks_update on public.daily_checks;
create policy daily_checks_update on public.daily_checks for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- badges：只能讀自己的；頒發由伺服器端函式處理（階段 5）
drop policy if exists badges_select on public.badges;
create policy badges_select on public.badges for select to authenticated
  using (user_id = auth.uid());

-- ───────────────────────── 函式 ─────────────────────────

-- 建立自己的個人資料並產生不重複的 6 位數好友碼（100000～999999）。
-- 已經有資料就直接回傳，所以重複呼叫是安全的。
create or replace function public.create_profile(p_nickname text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_name    text := btrim(coalesce(p_nickname, ''));
  v_profile public.profiles;
  v_try     int := 0;
begin
  if v_uid is null then
    raise exception '請先登入' using errcode = '28000';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 12 then
    raise exception '暱稱要 1 到 12 個字' using errcode = '22023';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if found then
    return v_profile;
  end if;

  loop
    v_try := v_try + 1;
    begin
      insert into public.profiles (id, nickname, friend_code)
      values (v_uid, v_name, (floor(random() * 900000) + 100000)::int::text)
      returning * into v_profile;
      return v_profile;
    exception when unique_violation then
      -- 同時送出兩次時，id 可能已被另一個請求寫入
      select * into v_profile from public.profiles where id = v_uid;
      if found then
        return v_profile;
      end if;
      if v_try >= 20 then
        raise exception '暫時產生不出好友碼，請再試一次' using errcode = '55000';
      end if;
    end;
  end loop;
end;
$$;

revoke all on function public.create_profile(text) from public, anon;
grant execute on function public.create_profile(text) to authenticated;

-- ───────────────────────── Realtime ─────────────────────────
-- 邀請要即時推給對方（階段 3）。Presence 與 Broadcast 不需要在這裡設定。
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.invitations;
    exception when duplicate_object then
      null;
    end;
  end if;
end;
$$;

-- ───────────────────────── 登入防護 ─────────────────────────
-- 記錄「註冊」與「輸入臨時密碼失敗」的次數，用來限制同一個網路短時間內試太多次。
-- 只存雜湊過的 IP，不存真正的 IP。只有伺服器（service role）能讀寫。
create table if not exists public.auth_attempts (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('register', 'pair_fail')),
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index if not exists auth_attempts_lookup_idx on public.auth_attempts (kind, ip_hash, created_at);
alter table public.auth_attempts enable row level security;  -- 沒有任何 policy：只有 service role 能用
revoke all on public.auth_attempts from anon, authenticated;
revoke all on public.pair_codes from anon, authenticated;

-- 加好友：查錯好友碼的次數也記在 auth_attempts（kind = 'friend_fail'）
alter table public.auth_attempts drop constraint if exists auth_attempts_kind_check;
alter table public.auth_attempts add constraint auth_attempts_kind_check
  check (kind in ('register', 'pair_fail', 'friend_fail'));

-- 邀請被接受後，記下建立的對戰，發出邀請的人才知道要進哪個房間
alter table public.invitations add column if not exists match_id uuid references public.matches (id) on delete set null;
