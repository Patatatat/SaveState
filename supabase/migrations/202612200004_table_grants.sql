-- ============================================================================
-- SaveState Migration 0004: Explicit Role Table Grants
-- Grants CRUD permissions to the `authenticated` role (enforced by RLS) and
-- revokes direct anonymous table access.
-- ============================================================================

grant usage on schema public to authenticated, service_role;

revoke all on table
  public.profiles,
  public.games,
  public.playthroughs,
  public.sessions,
  public.attachments,
  public.ai_recaps
from anon;

grant select, insert, update, delete on table
  public.profiles,
  public.games,
  public.playthroughs,
  public.sessions,
  public.attachments,
  public.ai_recaps
to authenticated;

grant all on table
  public.profiles,
  public.games,
  public.playthroughs,
  public.sessions,
  public.attachments,
  public.ai_recaps
to service_role;
