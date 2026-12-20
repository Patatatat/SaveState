import { getSupabaseClient } from "@/lib/supabase/client";
import type { GameStatus, PlaythroughStatus } from "@/types/database";

export interface SearchGame {
  id: string;
  title: string;
  platform: string;
  genre: string;
  status: GameStatus;
}

export interface SearchPlaythrough {
  id: string;
  name: string;
  status: PlaythroughStatus;
  difficulty: string;
  current_chapter: string;
  current_location: string;
  current_objective: string;
  game?: { id: string; title: string; platform: string } | null;
}

export interface SearchSession {
  id: string;
  playthrough_id: string;
  session_date: string;
  location: string;
  chapter_or_quest: string;
  summary: string;
  important_events: string;
  current_objectives: string;
  notes: string;
  playthrough?: {
    id: string;
    name: string;
    game?: { id: string; title: string; platform: string } | null;
  } | null;
}

function sanitizePattern(input: string): string {
  return input
    .replace(/[%_\\]/g, "\\$&")
    .replace(/[,()]/g, " ")
    .trim();
}

export async function searchArchive(rawQuery: string): Promise<{
  games: SearchGame[];
  playthroughs: SearchPlaythrough[];
  sessions: SearchSession[];
}> {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { games: [], playthroughs: [], sessions: [] };
  }
  if (trimmed.length > 120) {
    throw new Error("Search query is too long (max 120 characters).");
  }

  const safe = sanitizePattern(trimmed);
  if (!safe) {
    return { games: [], playthroughs: [], sessions: [] };
  }

  const supabase = getSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) {
    throw new Error("Authentication required.");
  }

  const userId = userRes.user.id;
  const pattern = `%${safe}%`;

  const [gamesRes, playthroughsRes, sessionsRes] = await Promise.all([
    supabase
      .from("games")
      .select("id, title, platform, genre, status, updated_at")
      .eq("user_id", userId)
      .or(
        `title.ilike.${pattern},platform.ilike.${pattern},genre.ilike.${pattern},notes.ilike.${pattern}`
      )
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase
      .from("playthroughs")
      .select(
        "id, name, status, difficulty, current_chapter, current_location, current_objective, updated_at, game:games(id, title, platform)"
      )
      .eq("user_id", userId)
      .or(
        `name.ilike.${pattern},current_chapter.ilike.${pattern},current_location.ilike.${pattern},current_objective.ilike.${pattern},notes.ilike.${pattern}`
      )
      .order("updated_at", { ascending: false })
      .limit(20),
    supabase
      .from("sessions")
      .select(
        "id, playthrough_id, session_date, location, chapter_or_quest, summary, important_events, current_objectives, notes, playthrough:playthroughs(id, name, game:games(id, title, platform))"
      )
      .eq("user_id", userId)
      .or(
        `summary.ilike.${pattern},important_events.ilike.${pattern},current_objectives.ilike.${pattern},notes.ilike.${pattern},location.ilike.${pattern},chapter_or_quest.ilike.${pattern}`
      )
      .order("session_date", { ascending: false })
      .limit(30),
  ]);

  if (gamesRes.error || playthroughsRes.error || sessionsRes.error) {
    throw new Error("Search failed. Please try again.");
  }

  return {
    games: (gamesRes.data ?? []) as unknown as SearchGame[],
    playthroughs: (playthroughsRes.data ?? []) as unknown as SearchPlaythrough[],
    sessions: (sessionsRes.data ?? []) as unknown as SearchSession[],
  };
}
