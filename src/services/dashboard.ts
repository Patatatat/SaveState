import { getSupabaseClient } from "@/lib/supabase/client";
import {
  createSignedStorageUrlsMap,
  GAME_COVERS_BUCKET,
} from "@/lib/supabase/storage";
import type { Game, GamingSession, Playthrough } from "@/types/database";

export interface DashboardData {
  stats: {
    totalGames: number;
    activePlaythroughs: number;
    totalSessions: number;
    totalLoggedMinutes: number;
  };
  recentGames: Game[];
  activePlaythroughs: Playthrough[];
  allPlaythroughs: Array<Pick<Playthrough, "id" | "name" | "game_id" | "game">>;
  recentSessions: GamingSession[];
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = getSupabaseClient();
  const { data: userRes, error: authErr } = await supabase.auth.getUser();
  if (authErr || !userRes.user) {
    throw new Error("Authentication required.");
  }

  const userId = userRes.user.id;

  const [gamesRes, playthroughsRes, sessionsRes] = await Promise.all([
    supabase
      .from("games")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("playthroughs")
      .select(
        "*, game:games(id, title, platform, genre, status, cover_storage_path), sessions(id, session_date, duration_minutes)"
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("sessions")
      .select(
        "id, playthrough_id, session_date, duration_minutes, location, chapter_or_quest, summary, important_events, current_objectives, notes, created_at, updated_at, user_id, playthrough:playthroughs(id, name, game_id, game:games(id, title, platform))"
      )
      .eq("user_id", userId)
      .order("session_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (gamesRes.error || playthroughsRes.error || sessionsRes.error) {
    throw new Error("Failed to load dashboard data.");
  }

  const allGames = gamesRes.data ?? [];
  const allPlaythroughRows = playthroughsRes.data ?? [];
  const allSessions = sessionsRes.data ?? [];

  const recentGameSlice = allGames.slice(0, 6);
  const coverUrls = await createSignedStorageUrlsMap(
    supabase,
    GAME_COVERS_BUCKET,
    recentGameSlice.map((g) => g.cover_storage_path)
  );

  const recentGames: Game[] = recentGameSlice.map((g) => ({
    ...g,
    cover_url: g.cover_storage_path
      ? coverUrls.get(g.cover_storage_path) ?? null
      : null,
  })) as Game[];

  const enrichedPlaythroughs: Playthrough[] = allPlaythroughRows.map((row) => {
    const sessions = Array.isArray(row.sessions) ? row.sessions : [];
    const lastSessionDate =
      sessions
        .map((s: { session_date?: string }) => s.session_date)
        .filter(Boolean)
        .sort()
        .at(-1) ?? null;

    return {
      ...row,
      sessions: undefined,
      session_count: sessions.length,
      last_session_date: lastSessionDate,
    } as unknown as Playthrough;
  });

  const activePlaythroughs = enrichedPlaythroughs
    .filter((p) => p.status === "active")
    .slice(0, 6);

  const totalLoggedMinutes = allSessions.reduce(
    (sum, s) => sum + (s.duration_minutes ?? 0),
    0
  );

  return {
    stats: {
      totalGames: allGames.length,
      activePlaythroughs: enrichedPlaythroughs.filter(
        (p) => p.status === "active"
      ).length,
      totalSessions: allSessions.length,
      totalLoggedMinutes,
    },
    recentGames,
    activePlaythroughs,
    allPlaythroughs: enrichedPlaythroughs.map((p) => ({
      id: p.id,
      name: p.name,
      game_id: p.game_id,
      game: p.game,
    })),
    recentSessions: allSessions.slice(0, 6) as unknown as GamingSession[],
  };
}
