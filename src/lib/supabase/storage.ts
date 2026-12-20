import type { SupabaseClient } from "@supabase/supabase-js";

export const GAME_COVERS_BUCKET = "game-covers";
export const SESSION_SCREENSHOTS_BUCKET = "session-screenshots";

const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour

export function buildOwnedStoragePath(
  userId: string,
  entityId: string,
  extension: string
): string {
  const uniqueName = crypto.randomUUID();
  return `${userId}/${entityId}/${uniqueName}.${extension}`;
}

export function verifyStoragePathOwnership(
  storagePath: string,
  userId: string
): boolean {
  return storagePath.startsWith(`${userId}/`) && !storagePath.includes("..");
}

export async function createSignedStorageUrl(
  supabase: SupabaseClient,
  bucket: string,
  storagePath: string | null | undefined
): Promise<string | null> {
  if (!storagePath) return null;
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}

export async function createSignedStorageUrlsMap(
  supabase: SupabaseClient,
  bucket: string,
  paths: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const uniquePaths = Array.from(
    new Set(paths.filter((p): p is string => Boolean(p && p.trim().length > 0)))
  );
  const map = new Map<string, string>();
  if (uniquePaths.length === 0) return map;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);

  if (error || !data) {
    return map;
  }

  for (const item of data) {
    if (item.path && item.signedUrl) {
      map.set(item.path, item.signedUrl);
    }
  }
  return map;
}
