import { getSupabaseClient } from "@/lib/supabase/client";
import { updateProfileSchema } from "@/lib/validation/schemas";
import type { Profile } from "@/types/database";

export async function updateUserProfile(input: {
  display_name: string;
  preferred_platform: string | null;
}): Promise<Profile> {
  const parsed = updateProfileSchema.parse(input);
  const supabase = getSupabaseClient();
  const { data: userRes, error: authErr } = await supabase.auth.getUser();
  if (authErr || !userRes.user) {
    throw new Error("You must be signed in to update your profile.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userRes.user.id,
        display_name: parsed.display_name,
        preferred_platform: parsed.preferred_platform,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error || !data) {
    throw new Error("Failed to update profile settings.");
  }

  return data as Profile;
}
