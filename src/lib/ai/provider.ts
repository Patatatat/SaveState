import type { CatchMeUpRecap } from "@/lib/ai/schema";

export interface RecapSessionContext {
  id: string;
  session_date: string;
  duration_minutes: number | null;
  location: string;
  chapter_or_quest: string;
  summary: string;
  important_events: string;
  current_objectives: string;
  notes: string;
  attachment_captions: string[];
}

export interface RecapPromptInput {
  game: {
    title: string;
    platform: string;
    genre: string;
    developer: string | null;
    release_year: number | null;
  };
  playthrough: {
    id: string;
    name: string;
    difficulty: string;
    status: string;
    started_at: string | null;
    completed_at: string | null;
    current_chapter: string;
    current_location: string;
    current_objective: string;
    notes: string;
  };
  sessions: RecapSessionContext[];
}

export interface RecapProviderResult {
  provider: string;
  model: string;
  promptVersion: string;
  recap: CatchMeUpRecap;
}

export interface RecapProvider {
  readonly name: string;
  generateRecap(input: RecapPromptInput): Promise<RecapProviderResult>;
}
