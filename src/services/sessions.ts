import { getSupabaseClient } from "@/lib/supabase/client";
import {
  createSignedStorageUrlsMap,
  SESSION_SCREENSHOTS_BUCKET,
  verifyStoragePathOwnership,
} from "@/lib/supabase/storage";
import {
  createSessionSchema,
  updateSessionSchema,
  uuidSchema,
} from "@/lib/validation/schemas";
import type { GamingSession } from "@/types/database";

async function requireUserId(): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error("You must be signed in to manage gaming sessions.");
  }
  return data.user.id;
}

async function attachSignedUrls(
  rawSessions: Array<Record<string, unknown>>
): Promise<GamingSession[]> {
  const supabase = getSupabaseClient();
  const allPaths: string[] = [];

  for (const s of rawSessions) {
    if (Array.isArray(s.attachments)) {
      for (const a of s.attachments as Array<{ storage_path?: string }>) {
        if (a.storage_path) allPaths.push(a.storage_path);
      }
    }
  }

  const signedUrls = await createSignedStorageUrlsMap(
    supabase,
    SESSION_SCREENSHOTS_BUCKET,
    allPaths
  );

  return rawSessions.map((s) => ({
    ...s,
    attachments: Array.isArray(s.attachments)
      ? (s.attachments as Array<{ storage_path: string }>).map((a) => ({
          ...a,
          signed_url: signedUrls.get(a.storage_path) ?? null,
        }))
      : [],
  })) as unknown as GamingSession[];
}

export async function listSessions(options?: {
  playthroughId?: string;
  playthroughIds?: string[];
  limit?: number;
}): Promise<GamingSession[]> {
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  if (options?.playthroughIds && options.playthroughIds.length === 0) {
    return [];
  }

  let query = supabase
    .from("sessions")
    .select(
      "*, attachments(*), playthrough:playthroughs(id, name, game_id, game:games(id, title, platform))"
    )
    .eq("user_id", userId)
    .order("session_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(options?.limit ?? 100);

  if (options?.playthroughId) {
    query = query.eq("playthrough_id", uuidSchema.parse(options.playthroughId));
  } else if (options?.playthroughIds) {
    query = query.in("playthrough_id", options.playthroughIds);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error("Failed to load gaming sessions.");
  }

  return attachSignedUrls((data ?? []) as Array<Record<string, unknown>>);
}

export async function createSession(input: unknown): Promise<GamingSession> {
  const userId = await requireUserId();
  const parsed = createSessionSchema.parse(input);
  const supabase = getSupabaseClient();

  const { data: session, error } = await supabase
    .from("sessions")
    .insert({
      user_id: userId,
      playthrough_id: parsed.playthrough_id,
      session_date: parsed.session_date,
      duration_minutes: parsed.duration_minutes,
      location: parsed.location,
      chapter_or_quest: parsed.chapter_or_quest,
      summary: parsed.summary,
      important_events: parsed.important_events,
      current_objectives: parsed.current_objectives,
      notes: parsed.notes,
    })
    .select(
      "*, playthrough:playthroughs(id, name, game_id, game:games(id, title, platform))"
    )
    .single();

  if (error || !session) {
    throw new Error(error?.message || "Failed to record gaming session.");
  }

  if (parsed.sync_playthrough_progress) {
    const updates: Record<string, string> = {};
    if (parsed.chapter_or_quest) updates.current_chapter = parsed.chapter_or_quest;
    if (parsed.location) updates.current_location = parsed.location;
    if (parsed.current_objectives) {
      updates.current_objective = parsed.current_objectives.slice(0, 1000);
    }

    if (Object.keys(updates).length > 0) {
      await supabase
        .from("playthroughs")
        .update(updates)
        .eq("id", parsed.playthrough_id)
        .eq("user_id", userId);
    }
  }

  return { ...session, attachments: [] } as unknown as GamingSession;
}

export async function updateSession(
  id: string,
  input: unknown
): Promise<GamingSession> {
  const sessionId = uuidSchema.parse(id);
  const userId = await requireUserId();
  const parsed = updateSessionSchema.parse(input);
  const supabase = getSupabaseClient();

  const { data: session, error } = await supabase
    .from("sessions")
    .update(parsed)
    .eq("id", sessionId)
    .eq("user_id", userId)
    .select(
      "*, attachments(*), playthrough:playthroughs(id, name, game_id, game:games(id, title, platform))"
    )
    .single();

  if (error || !session) {
    throw new Error(error?.message || "Failed to update session.");
  }

  const enriched = await attachSignedUrls([
    session as unknown as Record<string, unknown>,
  ]);
  return enriched[0];
}

export async function deleteSession(session: GamingSession): Promise<void> {
  const sessionId = uuidSchema.parse(session.id);
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const pathsToRemove = (session.attachments ?? [])
    .map((a) => a.storage_path)
    .filter((p) => verifyStoragePathOwnership(p, userId));

  const { error } = await supabase
    .from("sessions")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (error) {
    throw new Error("Failed to delete gaming session.");
  }

  if (pathsToRemove.length > 0) {
    await supabase.storage
      .from(SESSION_SCREENSHOTS_BUCKET)
      .remove(pathsToRemove);
  }
}
