import { getSupabaseClient } from "@/lib/supabase/client";
import { uuidSchema } from "@/lib/validation/schemas";
import type { AiRecapRecord } from "@/types/database";

export async function listRecapsForPlaythrough(
  playthroughId: string
): Promise<AiRecapRecord[]> {
  if (!uuidSchema.safeParse(playthroughId).success) return [];
  const supabase = getSupabaseClient();
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) {
    throw new Error("You must be signed in to view recaps.");
  }

  const { data, error } = await supabase
    .from("ai_recaps")
    .select("*")
    .eq("playthrough_id", playthroughId)
    .eq("user_id", userRes.user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    throw new Error("Failed to load recap history.");
  }

  return (data ?? []) as unknown as AiRecapRecord[];
}

/**
 * Invokes the secure `catch-me-up` Supabase Edge Function using the user's JWT.
 * OpenAI credentials NEVER leave the Supabase Edge Function environment.
 */
export async function generateCatchMeUpRecap(
  playthroughId: string
): Promise<AiRecapRecord> {
  const validId = uuidSchema.parse(playthroughId);
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.functions.invoke("catch-me-up", {
    body: { playthroughId: validId },
  });

  if (error) {
    // Extract detailed error message from Edge Function response when available
    let detailedMessage =
      "Unable to generate Catch Me Up recap. Ensure the `catch-me-up` Supabase Edge Function is deployed and OPENAI_API_KEY is set as a Supabase secret.";

    if (error.context instanceof Response) {
      try {
        const body = await error.context.json();
        if (typeof body?.error === "string" && body.error.trim()) {
          detailedMessage = body.error;
        }
      } catch {
        // Fallback to default message
      }
    } else if (error.message) {
      detailedMessage = error.message;
    }

    throw new Error(detailedMessage);
  }

  if (!data?.recap) {
    throw new Error("Edge Function returned an unexpected response.");
  }

  return data.recap as AiRecapRecord;
}
