-- 1. Tạo bảng profiles (Lưu thông tin người dùng và credit) nếu chưa tồn tại
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text,
  full_name text,
  avatar_url text,
  daily_credits int default 5,
  extra_credits int default 0,
  last_reset_date date default current_date,
  subscription_tier text default 'free',
  subscription_end_date timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- Đảm bảo các cột mới tồn tại (nếu bảng đã có từ trước nhưng thiếu cột)
do $$
begin
  if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'daily_credits') then
    alter table public.profiles add column daily_credits int default 5;
  end if;
  if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'extra_credits') then
    alter table public.profiles add column extra_credits int default 0;
  end if;
  if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'last_reset_date') then
    alter table public.profiles add column last_reset_date date default current_date;
  end if;
  if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'subscription_tier') then
    alter table public.profiles add column subscription_tier text default 'free';
  end if;
  if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'subscription_end_date') then
    alter table public.profiles add column subscription_end_date timestamp with time zone;
  end if;
end $$;

-- 2. Tạo bảng search_history (Lưu lịch sử tra cứu) nếu chưa tồn tại
create table if not exists public.search_history (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  query text not null,
  category text not null,
  result_summary text,
  created_at timestamp with time zone default now()
);

-- 3. Trigger để tự động tạo profile khi đăng ký user mới
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'full_name', 
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing; -- Tránh lỗi nếu profile đã tồn tại
  return new;
end;
$$ language plpgsql security definer;

-- Xóa trigger cũ nếu tồn tại để tạo lại
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. Function để reset daily credits (Gọi từ App hoặc Cron)
create or replace function reset_daily_credits_if_needed(user_uuid uuid)
returns void as $$
declare
  last_date date;
begin
  select last_reset_date into last_date from public.profiles where id = user_uuid;
  
  if last_date < current_date then
    update public.profiles
    set daily_credits = 5,
        last_reset_date = current_date
    where id = user_uuid;
  end if;
end;
$$ language plpgsql security definer;

-- 5. Function để trừ credit khi tra cứu
create or replace function deduct_credit(user_uuid uuid)
returns boolean as $$
declare
  d_credits int;
  e_credits int;
begin
  -- Gọi hàm reset trước để đảm bảo có 5 lượt mới nếu qua ngày
  perform reset_daily_credits_if_needed(user_uuid);

  select daily_credits, extra_credits into d_credits, e_credits 
  from public.profiles where id = user_uuid;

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

-- 6. Function nạp gói Plus (Demo: Gọi khi thanh toán thành công)
create or replace function upgrade_to_plus(user_uuid uuid)
returns void as $$
begin
  update public.profiles
  set subscription_tier = 'plus',
      extra_credits = extra_credits + 100, -- Cộng thêm 100 credit
      subscription_end_date = now() + interval '1 month'
  where id = user_uuid;
end;
$$ language plpgsql security definer;

-- 7. Enable RLS (Row Level Security)
alter table public.profiles enable row level security;
alter table public.search_history enable row level security;

-- Xóa policies cũ trước khi tạo lại để tránh lỗi "policy already exists"
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can view own history" on public.search_history;
drop policy if exists "Users can insert own history" on public.search_history;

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
