import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid identifier format.");

export const gameStatusSchema = z.enum([
  "backlog",
  "playing",
  "paused",
  "completed",
  "abandoned",
]);

export const playthroughStatusSchema = z.enum([
  "active",
  "paused",
  "completed",
  "archived",
  "abandoned",
]);

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v ?? "");

const optionalNullableDate = z
  .union([
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

export const createGameSchema = z.object({
  title: z.string().trim().min(1, "Game title is required.").max(200),
  platform: z.string().trim().min(1, "Platform is required.").max(100),
  genre: optionalTrimmed(100),
  status: gameStatusSchema.default("backlog"),
  developer: z
    .string()
    .trim()
    .max(150)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  release_year: z
    .union([z.number().int().min(1970).max(2100), z.null(), z.literal("")])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  notes: optionalTrimmed(5000),
});

export const updateGameSchema = createGameSchema.partial();

export const createPlaythroughSchema = z
  .object({
    game_id: uuidSchema,
    name: z.string().trim().min(1, "Playthrough name is required.").max(150),
    difficulty: optionalTrimmed(80),
    status: playthroughStatusSchema.default("active"),
    started_at: optionalNullableDate,
    completed_at: optionalNullableDate,
    current_chapter: optionalTrimmed(200),
    current_location: optionalTrimmed(200),
    current_objective: optionalTrimmed(1000),
    notes: optionalTrimmed(5000),
  })
  .refine(
    (data) => {
      if (data.started_at && data.completed_at) {
        return data.completed_at >= data.started_at;
      }
      return true;
    },
    {
      message: "Completion date cannot be earlier than start date.",
      path: ["completed_at"],
    }
  );

export const updatePlaythroughSchema = z
  .object({
    name: z.string().trim().min(1, "Playthrough name is required.").max(150).optional(),
    difficulty: z.string().trim().max(80).optional(),
    status: playthroughStatusSchema.optional(),
    started_at: optionalNullableDate,
    completed_at: optionalNullableDate,
    current_chapter: z.string().trim().max(200).optional(),
    current_location: z.string().trim().max(200).optional(),
    current_objective: z.string().trim().max(1000).optional(),
    notes: z.string().trim().max(5000).optional(),
  })
  .refine(
    (data) => {
      if (data.started_at && data.completed_at) {
        return data.completed_at >= data.started_at;
      }
      return true;
    },
    {
      message: "Completion date cannot be earlier than start date.",
      path: ["completed_at"],
    }
  );

export const createSessionSchema = z
  .object({
    playthrough_id: uuidSchema,
    session_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Session date must be YYYY-MM-DD."),
    duration_minutes: z
      .union([z.number().int().min(1).max(1440), z.null(), z.literal("")])
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
    location: optionalTrimmed(200),
    chapter_or_quest: optionalTrimmed(200),
    summary: optionalTrimmed(8000),
    important_events: optionalTrimmed(8000),
    current_objectives: optionalTrimmed(4000),
    notes: optionalTrimmed(8000),
    sync_playthrough_progress: z.boolean().optional().default(true),
  })
  .refine(
    (data) =>
      Boolean(
        data.summary ||
          data.important_events ||
          data.current_objectives ||
          data.notes ||
          data.chapter_or_quest ||
          data.location
      ),
    {
      message:
        "Add at least a brief summary, event, objective, note, location, or chapter so this session is worth remembering.",
      path: ["summary"],
    }
  );

export const updateSessionSchema = z.object({
  session_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Session date must be YYYY-MM-DD.")
    .optional(),
  duration_minutes: z
    .union([z.number().int().min(1).max(1440), z.null(), z.literal("")])
    .optional()
    .transform((v) => (v === "" ? null : v)),
  location: z.string().trim().max(200).optional(),
  chapter_or_quest: z.string().trim().max(200).optional(),
  summary: z.string().trim().max(8000).optional(),
  important_events: z.string().trim().max(8000).optional(),
  current_objectives: z.string().trim().max(4000).optional(),
  notes: z.string().trim().max(8000).optional(),
});

export const updateAttachmentSchema = z.object({
  caption: z.string().trim().max(500),
});

export const updateProfileSchema = z.object({
  display_name: z.string().trim().min(1, "Display name is required.").max(100),
  preferred_platform: z
    .string()
    .trim()
    .max(80)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const COVER_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const SCREENSHOT_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export const MAX_COVER_BYTES = 5 * 1024 * 1024; // 5 MiB
export const MAX_SCREENSHOT_BYTES = 10 * 1024 * 1024; // 10 MiB

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export function validateImageUpload(
  file: { type: string; size: number; name: string },
  kind: "cover" | "screenshot"
): { ok: true; extension: string } | { ok: false; error: string } {
  const allowed: readonly string[] =
    kind === "cover" ? COVER_ALLOWED_MIME_TYPES : SCREENSHOT_ALLOWED_MIME_TYPES;
  const maxBytes = kind === "cover" ? MAX_COVER_BYTES : MAX_SCREENSHOT_BYTES;

  if (!allowed.includes(file.type)) {
    return {
      ok: false,
      error: `Unsupported image format (${file.type || "unknown"}). Allowed formats: JPG, PNG, WebP${kind === "screenshot" ? ", GIF" : ""}, AVIF.`,
    };
  }

  if (file.size <= 0) {
    return { ok: false, error: "Image file is empty." };
  }

  if (file.size > maxBytes) {
    const limitMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `Image exceeds the ${limitMb} MB size limit.`,
    };
  }

  const extension = MIME_TO_EXT[file.type] ?? "bin";
  return { ok: true, extension };
}
