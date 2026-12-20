import { getSupabaseClient } from "@/lib/supabase/client";
import {
  createPlaythroughSchema,
  updatePlaythroughSchema,
  uuidSchema,
} from "@/lib/validation/schemas";
import type { Playthrough } from "@/types/database";

async function requireUserId(): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error("You must be signed in to manage playthroughs.");
  }
  return data.user.id;
}

export async function listPlaythroughs(gameId?: string): Promise<Playthrough[]> {
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  let query = supabase
    .from("playthroughs")
    .select(
      "*, game:games(id, title, platform, genre, status, cover_storage_path), sessions(id, duration_minutes, session_date)"
    )
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (gameId) {
    query = query.eq("game_id", uuidSchema.parse(gameId));
  }

  const { data: rows, error } = await query;
  if (error) {
    throw new Error("Failed to load playthroughs.");
  }

  return (rows ?? []).map((row) => {
    const sessions = Array.isArray(row.sessions) ? row.sessions : [];
    const totalMinutes = sessions.reduce(
      (sum: number, s: { duration_minutes?: number | null }) =>
        sum + (s.duration_minutes ?? 0),
      0
    );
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
      total_minutes: totalMinutes,
      last_session_date: lastSessionDate,
    };
  }) as unknown as Playthrough[];
}

export async function getPlaythroughById(
  id: string
): Promise<Playthrough | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("playthroughs")
    .select("*, game:games(id, title, platform, genre, status, cover_storage_path)")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("Failed to load playthrough.");
  }

  return (data as unknown as Playthrough | null) ?? null;
}

export async function createPlaythrough(input: unknown): Promise<Playthrough> {
  const userId = await requireUserId();
  const parsed = createPlaythroughSchema.parse(input);
  const supabase = getSupabaseClient();

  const { data: playthrough, error } = await supabase
    .from("playthroughs")
    .insert({
      user_id: userId,
      game_id: parsed.game_id,
      name: parsed.name,
      difficulty: parsed.difficulty,
      status: parsed.status,
      started_at: parsed.started_at,
      completed_at: parsed.completed_at,
      current_chapter: parsed.current_chapter,
      current_location: parsed.current_location,
      current_objective: parsed.current_objective,
      notes: parsed.notes,
    })
    .select("*, game:games(id, title, platform, genre, status, cover_storage_path)")
    .single();

  if (error || !playthrough) {
    throw new Error(error?.message || "Failed to create playthrough.");
  }

  return {
    ...playthrough,
    session_count: 0,
    total_minutes: 0,
  } as unknown as Playthrough;
}

export async function updatePlaythrough(
  id: string,
  input: unknown
): Promise<Playthrough> {
  const playthroughId = uuidSchema.parse(id);
  const userId = await requireUserId();
  const parsed = updatePlaythroughSchema.parse(input);
  const supabase = getSupabaseClient();

  const { data: playthrough, error } = await supabase
    .from("playthroughs")
    .update(parsed)
    .eq("id", playthroughId)
    .eq("user_id", userId)
    .select("*, game:games(id, title, platform, genre, status, cover_storage_path)")
    .single();

  if (error || !playthrough) {
    throw new Error(error?.message || "Failed to update playthrough.");
  }

  return playthrough as unknown as Playthrough;
}

export async function deletePlaythrough(id: string): Promise<void> {
  const playthroughId = uuidSchema.parse(id);
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("playthroughs")
    .delete()
    .eq("id", playthroughId)
    .eq("user_id", userId);

  if (error) {
    throw new Error("Failed to delete playthrough.");
  }
}
