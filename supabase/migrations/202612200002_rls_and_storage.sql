-- ============================================================================
-- SaveState Migration 0002: Row Level Security (RLS) & Private Storage Buckets
-- Enforces strict per-user isolation on EVERY table and storage bucket.
-- ============================================================================

-- Enable RLS on all user-owned tables
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.playthroughs enable row level security;
alter table public.sessions enable row level security;
alter table public.attachments enable row level security;
alter table public.ai_recaps enable row level security;

-- ----------------------------------------------------------------------------
-- profiles policies
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete
  using (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- games policies
-- ----------------------------------------------------------------------------
drop policy if exists "games_select_own" on public.games;
create policy "games_select_own"
  on public.games for select
  using (auth.uid() = user_id);

drop policy if exists "games_insert_own" on public.games;
create policy "games_insert_own"
  on public.games for insert
  with check (auth.uid() = user_id);

drop policy if exists "games_update_own" on public.games;
create policy "games_update_own"
  on public.games for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "games_delete_own" on public.games;
create policy "games_delete_own"
  on public.games for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- playthroughs policies (also verifies parent game belongs to auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "playthroughs_select_own" on public.playthroughs;
create policy "playthroughs_select_own"
  on public.playthroughs for select
  using (auth.uid() = user_id);

drop policy if exists "playthroughs_insert_own" on public.playthroughs;
create policy "playthroughs_insert_own"
  on public.playthroughs for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.games g
      where g.id = game_id and g.user_id = auth.uid()
    )
  );

drop policy if exists "playthroughs_update_own" on public.playthroughs;
create policy "playthroughs_update_own"
  on public.playthroughs for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.games g
      where g.id = game_id and g.user_id = auth.uid()
    )
  );

drop policy if exists "playthroughs_delete_own" on public.playthroughs;
create policy "playthroughs_delete_own"
  on public.playthroughs for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- sessions policies (also verifies parent playthrough belongs to auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "sessions_select_own" on public.sessions;
create policy "sessions_select_own"
  on public.sessions for select
  using (auth.uid() = user_id);

drop policy if exists "sessions_insert_own" on public.sessions;
create policy "sessions_insert_own"
  on public.sessions for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.playthroughs p
      where p.id = playthrough_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "sessions_update_own" on public.sessions;
create policy "sessions_update_own"
  on public.sessions for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.playthroughs p
      where p.id = playthrough_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "sessions_delete_own" on public.sessions;
create policy "sessions_delete_own"
  on public.sessions for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- attachments policies (also verifies parent session belongs to auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "attachments_select_own" on public.attachments;
create policy "attachments_select_own"
  on public.attachments for select
  using (auth.uid() = user_id);

drop policy if exists "attachments_insert_own" on public.attachments;
create policy "attachments_insert_own"
  on public.attachments for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "attachments_update_own" on public.attachments;
create policy "attachments_update_own"
  on public.attachments for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "attachments_delete_own" on public.attachments;
create policy "attachments_delete_own"
  on public.attachments for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- ai_recaps policies (also verifies parent playthrough belongs to auth.uid())
-- ----------------------------------------------------------------------------
drop policy if exists "ai_recaps_select_own" on public.ai_recaps;
create policy "ai_recaps_select_own"
  on public.ai_recaps for select
  using (auth.uid() = user_id);

drop policy if exists "ai_recaps_insert_own" on public.ai_recaps;
create policy "ai_recaps_insert_own"
  on public.ai_recaps for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.playthroughs p
      where p.id = playthrough_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "ai_recaps_update_own" on public.ai_recaps;
create policy "ai_recaps_update_own"
  on public.ai_recaps for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "ai_recaps_delete_own" on public.ai_recaps;
create policy "ai_recaps_delete_own"
  on public.ai_recaps for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- Private Storage Buckets & Ownership Policies
-- Storage object paths MUST begin with `<user_id>/...`
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'game-covers',
    'game-covers',
    false,
    5242880, -- 5 MiB
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'session-screenshots',
    'session-screenshots',
    false,
    10485760, -- 10 MiB
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies for game-covers
drop policy if exists "game_covers_select_own" on storage.objects;
create policy "game_covers_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'game-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "game_covers_insert_own" on storage.objects;
create policy "game_covers_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'game-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "game_covers_update_own" on storage.objects;
create policy "game_covers_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'game-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'game-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "game_covers_delete_own" on storage.objects;
create policy "game_covers_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'game-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage policies for session-screenshots
drop policy if exists "session_screenshots_select_own" on storage.objects;
create policy "session_screenshots_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'session-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "session_screenshots_insert_own" on storage.objects;
create policy "session_screenshots_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'session-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "session_screenshots_update_own" on storage.objects;
create policy "session_screenshots_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'session-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'session-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "session_screenshots_delete_own" on storage.objects;
create policy "session_screenshots_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'session-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
