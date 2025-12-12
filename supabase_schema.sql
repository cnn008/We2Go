-- 1. Tạo bảng profiles (Lưu thông tin người dùng và credit)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text,
  full_name text,
  avatar_url text,
  daily_credits int default 5, -- 5 lượt miễn phí mỗi ngày
  extra_credits int default 0, -- Credit nạp thêm (Gói Plus: +100)
  last_reset_date date default current_date, -- Ngày cuối cùng reset daily_credits
  subscription_tier text default 'free', -- 'free' hoặc 'plus'
  subscription_end_date timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- 2. Tạo bảng search_history (Lưu lịch sử tra cứu)
create table if not exists public.search_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  query text not null,
  category text not null,
  result_summary text,
  created_at timestamp with time zone default now()
);

-- 3. Tạo bảng saved_places (Lưu địa điểm yêu thích)
create table if not exists public.saved_places (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  category text not null, -- 'destination', 'hotel', 'restaurant'
  address text,
  notes text,
  created_at timestamp with time zone default now()
);

-- 4. Trigger để tự động tạo profile khi đăng ký user mới
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, daily_credits, last_reset_date)
  values (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'full_name', 
    new.raw_user_meta_data->>'avatar_url',
    5,
    current_date
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if exists to avoid error on recreation
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 5. Helper: Đảm bảo profile tồn tại (fix lỗi user cũ không có profile)
create or replace function ensure_user_profile_exists(user_uuid uuid)
returns void as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, daily_credits, last_reset_date)
  select 
    id, 
    email, 
    raw_user_meta_data->>'full_name', 
    raw_user_meta_data->>'avatar_url',
    5,
    current_date
  from auth.users
  where id = user_uuid
  on conflict (id) do nothing;
end;
$$ language plpgsql security definer;

-- 6. Function reset daily credits (Đã update: Tự động tạo profile nếu thiếu)
create or replace function reset_daily_credits_if_needed(user_uuid uuid)
returns void as $$
declare
  last_date date;
begin
  -- Bước 1: Đảm bảo profile luôn tồn tại
  perform ensure_user_profile_exists(user_uuid);

  -- Bước 2: Kiểm tra và reset
  select last_reset_date into last_date from public.profiles where id = user_uuid;
  
  -- Nếu last_date là null hoặc nhỏ hơn ngày hiện tại thì reset
  if last_date is null or last_date < current_date then
    update public.profiles
    set daily_credits = 5,
        last_reset_date = current_date
    where id = user_uuid;
  end if;
end;
$$ language plpgsql security definer;

-- 7. Function trừ credit (Đã update: Tự động tạo profile nếu thiếu)
create or replace function deduct_credit(user_uuid uuid)
returns boolean as $$
declare
  d_credits int;
  e_credits int;
begin
  -- Gọi hàm reset (hàm này đã bao gồm việc ensure profile exists)
  perform reset_daily_credits_if_needed(user_uuid);

  select daily_credits, extra_credits into d_credits, e_credits 
  from public.profiles where id = user_uuid;
  
  -- Xử lý null an toàn
  if d_credits is null then d_credits := 0; end if;
  if e_credits is null then e_credits := 0; end if;

  if d_credits > 0 then
    update public.profiles set daily_credits = d_credits - 1 where id = user_uuid;
    return true;
  elsif e_credits > 0 then
    update public.profiles set extra_credits = e_credits - 1 where id = user_uuid;
    return true;
  else
    return false; -- Hết credit
  end if;
end;
$$ language plpgsql security definer;

-- 8. Function nạp gói Plus (Đã update: Tự động tạo profile nếu thiếu)
create or replace function upgrade_to_plus(user_uuid uuid)
returns void as $$
begin
  -- Đảm bảo profile tồn tại
  perform ensure_user_profile_exists(user_uuid);

  update public.profiles
  set subscription_tier = 'plus',
      extra_credits = coalesce(extra_credits, 0) + 100, -- Cộng thêm 100 credit
      subscription_end_date = now() + interval '1 month'
  where id = user_uuid;
end;
$$ language plpgsql security definer;

-- 9. Enable RLS (Row Level Security)
alter table public.profiles enable row level security;
alter table public.search_history enable row level security;
alter table public.saved_places enable row level security;

-- Drop policies if they exist to avoid error
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can view own history" on public.search_history;
drop policy if exists "Users can insert own history" on public.search_history;
drop policy if exists "Users can view own saved places" on public.saved_places;
drop policy if exists "Users can insert own saved places" on public.saved_places;
drop policy if exists "Users can delete own saved places" on public.saved_places;

-- Policy: Users can view/edit their own profile
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Policy: Users can view/insert their own history
create policy "Users can view own history" on public.search_history
  for select using (auth.uid() = user_id);
create policy "Users can insert own history" on public.search_history
  for insert with check (auth.uid() = user_id);

-- Policy: Users can manage their saved places
create policy "Users can view own saved places" on public.saved_places
  for select using (auth.uid() = user_id);
create policy "Users can insert own saved places" on public.saved_places
  for insert with check (auth.uid() = user_id);
create policy "Users can delete own saved places" on public.saved_places
  for delete using (auth.uid() = user_id);
