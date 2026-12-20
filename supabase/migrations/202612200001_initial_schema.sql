-- ============================================================================
-- SaveState Migration 0001: Initial Schema
-- Creates core user-owned tables:
--   profiles, games, playthroughs, sessions, attachments, ai_recaps
-- ============================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles (1:1 with auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 100),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 2048),
  preferred_platform text check (preferred_platform is null or char_length(preferred_platform) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically provision a profile row whenever a new Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(new.email, 'Player'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. games
-- ----------------------------------------------------------------------------
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  platform text not null check (char_length(trim(platform)) between 1 and 100),
  genre text not null default '' check (char_length(genre) <= 100),
  status text not null default 'backlog' check (
    status in ('backlog', 'playing', 'paused', 'completed', 'abandoned')
  ),
  cover_storage_path text check (cover_storage_path is null or char_length(cover_storage_path) <= 512),
  developer text check (developer is null or char_length(developer) <= 150),
  release_year integer check (release_year is null or (release_year >= 1970 and release_year <= 2100)),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_games_updated_at on public.games;
create trigger trg_games_updated_at
  before update on public.games
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. playthroughs
-- ----------------------------------------------------------------------------
create table if not exists public.playthroughs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 150),
  difficulty text not null default '' check (char_length(difficulty) <= 80),
  status text not null default 'active' check (
    status in ('active', 'paused', 'completed', 'archived', 'abandoned')
  ),
  started_at date,
  completed_at date,
  current_chapter text not null default '' check (char_length(current_chapter) <= 200),
  current_location text not null default '' check (char_length(current_location) <= 200),
  current_objective text not null default '' check (char_length(current_objective) <= 1000),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_playthrough_dates check (
    completed_at is null or started_at is null or completed_at >= started_at
  )
);

drop trigger if exists trg_playthroughs_updated_at on public.playthroughs;
create trigger trg_playthroughs_updated_at
  before update on public.playthroughs
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. sessions
-- ----------------------------------------------------------------------------
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  playthrough_id uuid not null references public.playthroughs(id) on delete cascade,
  session_date date not null default current_date,
  duration_minutes integer check (duration_minutes is null or (duration_minutes >= 1 and duration_minutes <= 1440)),
  location text not null default '' check (char_length(location) <= 200),
  chapter_or_quest text not null default '' check (char_length(chapter_or_quest) <= 200),
  summary text not null default '' check (char_length(summary) <= 8000),
  important_events text not null default '' check (char_length(important_events) <= 8000),
  current_objectives text not null default '' check (char_length(current_objectives) <= 4000),
  notes text not null default '' check (char_length(notes) <= 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_session_has_content check (
    char_length(trim(summary)) > 0
    or char_length(trim(important_events)) > 0
    or char_length(trim(current_objectives)) > 0
    or char_length(trim(notes)) > 0
    or char_length(trim(chapter_or_quest)) > 0
    or char_length(trim(location)) > 0
  )
);

drop trigger if exists trg_sessions_updated_at on public.sessions;
create trigger trg_sessions_updated_at
  before update on public.sessions
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. attachments
-- ----------------------------------------------------------------------------
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  storage_path text not null check (char_length(trim(storage_path)) between 1 and 512),
  file_name text not null check (char_length(trim(file_name)) between 1 and 255),
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif')
  ),
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  caption text not null default '' check (char_length(caption) <= 500),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. ai_recaps
-- ----------------------------------------------------------------------------
create table if not exists public.ai_recaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  playthrough_id uuid not null references public.playthroughs(id) on delete cascade,
  provider text not null check (char_length(trim(provider)) between 1 and 60),
  model text not null check (char_length(trim(model)) between 1 and 120),
  prompt_version text not null default 'v1' check (char_length(prompt_version) <= 40),
  session_count integer not null default 0 check (session_count >= 0),
  last_session_id uuid references public.sessions(id) on delete set null,
  recap_json jsonb not null,
  created_at timestamptz not null default now()
);
