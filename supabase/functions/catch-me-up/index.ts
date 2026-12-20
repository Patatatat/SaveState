import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { createRecapProvider } from "./openai-provider.ts";

const requestBodySchema = z.object({
  playthroughId: z.string().uuid("Invalid playthrough ID."),
});

Deno.serve(async (request: Request) => {
  const corsHeaders = buildCorsHeaders(request);

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed. Use POST." }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  const json = (payload: unknown, status = 200) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) {
      return json(
        { error: "Supabase environment variables are missing in Edge Function." },
        500
      );
    }

    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return json({ error: "Authentication required. Please sign in." }, 401);
    }

    // Create a user-scoped client so PostgreSQL RLS policies are strictly enforced
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return json({ error: "Invalid or expired session. Please sign in again." }, 401);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return json({ error: "Invalid JSON request body." }, 400);
    }

    const parsedBody = requestBodySchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return json(
        { error: parsedBody.error.issues[0]?.message ?? "Invalid request." },
        400
      );
    }

    const { playthroughId } = parsedBody.data;

    let provider;
    try {
      provider = createRecapProvider();
    } catch (err) {
      if (err instanceof Error && err.message === "AI_NOT_CONFIGURED") {
        return json(
          {
            error:
              "Catch Me Up AI is not configured yet. Set the OPENAI_API_KEY secret on your Supabase Edge Function (supabase secrets set OPENAI_API_KEY=...).",
          },
          503
        );
      }
      throw err;
    }

    // Strictly load ONLY this user's single selected playthrough and its game metadata
    const { data: playthrough, error: ptError } = await supabase
      .from("playthroughs")
      .select(
        "*, game:games(id, title, platform, genre, developer, release_year)"
      )
      .eq("id", playthroughId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (ptError) {
      console.error(
        JSON.stringify({ level: "error", event: "recap.playthrough_error" })
      );
      return json({ error: "Failed to load playthrough." }, 500);
    }
    if (!playthrough || !playthrough.game) {
      return json({ error: "Playthrough not found." }, 404);
    }

    // Load ONLY sessions belonging to this playthrough and user, oldest -> newest
    const { data: sessions, error: sessionsError } = await supabase
      .from("sessions")
      .select("*, attachments(caption)")
      .eq("playthrough_id", playthroughId)
      .eq("user_id", user.id)
      .order("session_date", { ascending: true })
      .order("created_at", { ascending: true });

    if (sessionsError) {
      return json({ error: "Failed to load session history." }, 500);
    }

    if (!sessions || sessions.length === 0) {
      return json(
        {
          error:
            "Record at least one gaming session in this playthrough before running Catch Me Up.",
        },
        400
      );
    }

    const game = Array.isArray(playthrough.game)
      ? playthrough.game[0]
      : playthrough.game;

    const result = await provider.generateRecap({
      game: {
        title: game.title,
        platform: game.platform,
        genre: game.genre ?? "",
        developer: game.developer ?? null,
        release_year: game.release_year ?? null,
      },
      playthrough: {
        id: playthrough.id,
        name: playthrough.name,
        difficulty: playthrough.difficulty ?? "",
        status: playthrough.status,
        started_at: playthrough.started_at,
        completed_at: playthrough.completed_at,
        current_chapter: playthrough.current_chapter ?? "",
        current_location: playthrough.current_location ?? "",
        current_objective: playthrough.current_objective ?? "",
        notes: playthrough.notes ?? "",
      },
      sessions: sessions.map((s) => ({
        id: s.id,
        session_date: s.session_date,
        duration_minutes: s.duration_minutes,
        location: s.location ?? "",
        chapter_or_quest: s.chapter_or_quest ?? "",
        summary: s.summary ?? "",
        important_events: s.important_events ?? "",
        current_objectives: s.current_objectives ?? "",
        notes: s.notes ?? "",
        attachment_captions: Array.isArray(s.attachments)
          ? s.attachments
              .map((a: { caption?: string }) => a.caption?.trim())
              .filter((c: string | undefined): c is string => Boolean(c))
          : [],
      })),
    });

    const lastSession = sessions[sessions.length - 1];

    const { data: savedRecap, error: saveError } = await supabase
      .from("ai_recaps")
      .insert({
        user_id: user.id,
        playthrough_id: playthroughId,
        provider: result.provider,
        model: result.model,
        prompt_version: result.promptVersion,
        session_count: sessions.length,
        last_session_id: lastSession?.id ?? null,
        recap_json: result.recap,
      })
      .select("*")
      .single();

    if (saveError || !savedRecap) {
      return json(
        { error: "Recap was generated, but failed to persist to database." },
        500
      );
    }

    return json({ recap: savedRecap }, 201);
  } catch (err) {
    console.error(
      JSON.stringify({
        level: "error",
        event: "recap.unhandled_error",
        message: err instanceof Error ? err.message : "Unknown error",
      })
    );
    return json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to generate Catch Me Up recap.",
      },
      500
    );
  }
});
