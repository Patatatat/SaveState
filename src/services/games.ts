import { getSupabaseClient } from "@/lib/supabase/client";
import {
  buildOwnedStoragePath,
  createSignedStorageUrl,
  createSignedStorageUrlsMap,
  GAME_COVERS_BUCKET,
  verifyStoragePathOwnership,
} from "@/lib/supabase/storage";
import {
  createGameSchema,
  updateGameSchema,
  uuidSchema,
  validateImageUpload,
} from "@/lib/validation/schemas";
import type { Game } from "@/types/database";

async function requireUserId(): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error("You must be signed in to access your game library.");
  }
  return data.user.id;
}

export async function listGames(): Promise<Game[]> {
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const { data: rows, error } = await supabase
    .from("games")
    .select("*, playthroughs(id)")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error("Failed to load your game library.");
  }

  const signedUrls = await createSignedStorageUrlsMap(
    supabase,
    GAME_COVERS_BUCKET,
    (rows ?? []).map((g) => g.cover_storage_path)
  );

  return (rows ?? []).map((row) => ({
    ...row,
    playthroughs: undefined,
    playthrough_count: Array.isArray(row.playthroughs)
      ? row.playthroughs.length
      : 0,
    cover_url: row.cover_storage_path
      ? signedUrls.get(row.cover_storage_path) ?? null
      : null,
  })) as Game[];
}

export async function listGameChoices(): Promise<
  Array<Pick<Game, "id" | "title" | "platform">>
> {
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("games")
    .select("id, title, platform")
    .eq("user_id", userId)
    .order("title", { ascending: true });

  if (error) {
    throw new Error("Failed to load games.");
  }
  return (data ?? []) as Array<Pick<Game, "id" | "title" | "platform">>;
}

export async function getGameById(id: string): Promise<Game | null> {
  if (!uuidSchema.safeParse(id).success) return null;
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const { data: game, error } = await supabase
    .from("games")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("Failed to load game details.");
  }
  if (!game) return null;

  const coverUrl = await createSignedStorageUrl(
    supabase,
    GAME_COVERS_BUCKET,
    game.cover_storage_path
  );

  return {
    ...game,
    cover_url: coverUrl,
  } as Game;
}

export async function createGame(input: unknown): Promise<Game> {
  const userId = await requireUserId();
  const parsed = createGameSchema.parse(input);
  const supabase = getSupabaseClient();

  const { data: game, error } = await supabase
    .from("games")
    .insert({
      user_id: userId,
      title: parsed.title,
      platform: parsed.platform,
      genre: parsed.genre,
      status: parsed.status,
      developer: parsed.developer,
      release_year: parsed.release_year,
      notes: parsed.notes,
    })
    .select("*")
    .single();

  if (error || !game) {
    throw new Error(error?.message || "Failed to add game.");
  }

  return { ...game, playthrough_count: 0, cover_url: null } as Game;
}

export async function updateGame(id: string, input: unknown): Promise<Game> {
  const gameId = uuidSchema.parse(id);
  const userId = await requireUserId();
  const parsed = updateGameSchema.parse(input);
  const supabase = getSupabaseClient();

  const { data: game, error } = await supabase
    .from("games")
    .update(parsed)
    .eq("id", gameId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error || !game) {
    throw new Error(error?.message || "Failed to update game.");
  }

  const coverUrl = await createSignedStorageUrl(
    supabase,
    GAME_COVERS_BUCKET,
    game.cover_storage_path
  );

  return { ...game, cover_url: coverUrl } as Game;
}

export async function uploadGameCover(
  gameId: string,
  file: File,
  previousPath?: string | null
): Promise<{ cover_storage_path: string; cover_url: string | null }> {
  const validGameId = uuidSchema.parse(gameId);
  const userId = await requireUserId();
  const validation = validateImageUpload(file, "cover");
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const supabase = getSupabaseClient();
  const storagePath = buildOwnedStoragePath(
    userId,
    validGameId,
    validation.extension
  );

  const { error: uploadError } = await supabase.storage
    .from(GAME_COVERS_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error("Failed to upload cover image to private storage.");
  }

  const { error: updateError } = await supabase
    .from("games")
    .update({ cover_storage_path: storagePath })
    .eq("id", validGameId)
    .eq("user_id", userId);

  if (updateError) {
    await supabase.storage.from(GAME_COVERS_BUCKET).remove([storagePath]);
    throw new Error("Failed to save cover image reference.");
  }

  if (
    previousPath &&
    previousPath !== storagePath &&
    verifyStoragePathOwnership(previousPath, userId)
  ) {
    await supabase.storage.from(GAME_COVERS_BUCKET).remove([previousPath]);
  }

  const signedUrl = await createSignedStorageUrl(
    supabase,
    GAME_COVERS_BUCKET,
    storagePath
  );

  return { cover_storage_path: storagePath, cover_url: signedUrl };
}

export async function deleteGame(
  id: string,
  coverStoragePath?: string | null
): Promise<void> {
  const gameId = uuidSchema.parse(id);
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("games")
    .delete()
    .eq("id", gameId)
    .eq("user_id", userId);

  if (error) {
    throw new Error("Failed to remove game.");
  }

  if (
    coverStoragePath &&
    verifyStoragePathOwnership(coverStoragePath, userId)
  ) {
    await supabase.storage.from(GAME_COVERS_BUCKET).remove([coverStoragePath]);
  }
}
