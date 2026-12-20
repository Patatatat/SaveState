-- ============================================================================
-- SaveState Migration 0003: Indexes & Search Optimization
-- ============================================================================

create extension if not exists pg_trgm;

-- Foreign key and timeline access indexes
create index if not exists idx_games_user_updated
  on public.games (user_id, updated_at desc);

create index if not exists idx_games_user_status
  on public.games (user_id, status);

create index if not exists idx_playthroughs_user_updated
  on public.playthroughs (user_id, updated_at desc);

create index if not exists idx_playthroughs_game
  on public.playthroughs (game_id, created_at desc);

create index if not exists idx_playthroughs_user_status
  on public.playthroughs (user_id, status);

create index if not exists idx_sessions_playthrough_chrono
  on public.sessions (playthrough_id, session_date desc, created_at desc);

create index if not exists idx_sessions_user_chrono
  on public.sessions (user_id, session_date desc, created_at desc);

create index if not exists idx_attachments_session
  on public.attachments (session_id, created_at asc);

create index if not exists idx_attachments_user
  on public.attachments (user_id, created_at desc);

create index if not exists idx_ai_recaps_playthrough_created
  on public.ai_recaps (playthrough_id, created_at desc);

create index if not exists idx_ai_recaps_user
  on public.ai_recaps (user_id, created_at desc);

-- Trigram indexes to accelerate case-insensitive search across titles, playthroughs, notes, and objectives
create index if not exists idx_games_title_trgm
  on public.games using gin (title gin_trgm_ops);

create index if not exists idx_playthroughs_name_trgm
  on public.playthroughs using gin (name gin_trgm_ops);

create index if not exists idx_playthroughs_objective_trgm
  on public.playthroughs using gin (current_objective gin_trgm_ops);

create index if not exists idx_sessions_summary_trgm
  on public.sessions using gin (summary gin_trgm_ops);

create index if not exists idx_sessions_notes_trgm
  on public.sessions using gin (notes gin_trgm_ops);

create index if not exists idx_sessions_objectives_trgm
  on public.sessions using gin (current_objectives gin_trgm_ops);
