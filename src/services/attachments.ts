import { getSupabaseClient } from "@/lib/supabase/client";
import {
  buildOwnedStoragePath,
  createSignedStorageUrl,
  SESSION_SCREENSHOTS_BUCKET,
  verifyStoragePathOwnership,
} from "@/lib/supabase/storage";
import {
  updateAttachmentSchema,
  uuidSchema,
  validateImageUpload,
} from "@/lib/validation/schemas";
import type { Attachment } from "@/types/database";

async function requireUserId(): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error("You must be signed in to manage screenshots.");
  }
  return data.user.id;
}

export async function uploadSessionScreenshot(
  sessionId: string,
  file: File,
  caption = ""
): Promise<Attachment> {
  const validSessionId = uuidSchema.parse(sessionId);
  const userId = await requireUserId();
  const validation = validateImageUpload(file, "screenshot");
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const supabase = getSupabaseClient();
  const storagePath = buildOwnedStoragePath(
    userId,
    validSessionId,
    validation.extension
  );

  const { error: uploadError } = await supabase.storage
    .from(SESSION_SCREENSHOTS_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error("Failed to upload screenshot to private storage.");
  }

  const safeFileName = (file.name || `screenshot.${validation.extension}`).slice(
    0,
    255
  );

  const { data: attachment, error: insertError } = await supabase
    .from("attachments")
    .insert({
      user_id: userId,
      session_id: validSessionId,
      storage_path: storagePath,
      file_name: safeFileName,
      mime_type: file.type,
      file_size_bytes: file.size,
      caption: caption.trim().slice(0, 500),
    })
    .select("*")
    .single();

  if (insertError || !attachment) {
    await supabase.storage
      .from(SESSION_SCREENSHOTS_BUCKET)
      .remove([storagePath]);
    throw new Error("Failed to save screenshot metadata.");
  }

  const signedUrl = await createSignedStorageUrl(
    supabase,
    SESSION_SCREENSHOTS_BUCKET,
    storagePath
  );

  return {
    ...attachment,
    signed_url: signedUrl,
  } as Attachment;
}

export async function updateAttachmentCaption(
  attachmentId: string,
  caption: string
): Promise<Attachment> {
  const validId = uuidSchema.parse(attachmentId);
  const userId = await requireUserId();
  const parsed = updateAttachmentSchema.parse({ caption });
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("attachments")
    .update({ caption: parsed.caption })
    .eq("id", validId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error("Failed to update screenshot caption.");
  }

  return data as Attachment;
}

export async function deleteAttachment(attachment: Attachment): Promise<void> {
  const validId = uuidSchema.parse(attachment.id);
  const userId = await requireUserId();
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from("attachments")
    .delete()
    .eq("id", validId)
    .eq("user_id", userId);

  if (error) {
    throw new Error("Failed to delete screenshot.");
  }

  if (
    attachment.storage_path &&
    verifyStoragePathOwnership(attachment.storage_path, userId)
  ) {
    await supabase.storage
      .from(SESSION_SCREENSHOTS_BUCKET)
      .remove([attachment.storage_path]);
  }
}
