import type { CatchMeUpRecap } from "@/lib/ai/schema";

export type GameStatus =
  | "backlog"
  | "playing"
  | "paused"
  | "completed"
  | "abandoned";

export type PlaythroughStatus =
  | "active"
  | "paused"
  | "completed"
  | "archived"
  | "abandoned";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  preferred_platform: string | null;
  created_at: string;
  updated_at: string;
}

export interface Game {
  id: string;
  user_id: string;
  title: string;
  platform: string;
  genre: string;
  status: GameStatus;
  cover_storage_path: string | null;
  cover_url?: string | null;
  developer: string | null;
  release_year: number | null;
  notes: string;
  created_at: string;
  updated_at: string;
  playthrough_count?: number;
  session_count?: number;
  last_played_at?: string | null;
}

export interface Playthrough {
  id: string;
  user_id: string;
  game_id: string;
  name: string;
  difficulty: string;
  status: PlaythroughStatus;
  started_at: string | null;
  completed_at: string | null;
  current_chapter: string;
  current_location: string;
  current_objective: string;
  notes: string;
  created_at: string;
  updated_at: string;
  game?: Pick<Game, "id" | "title" | "platform" | "genre" | "cover_storage_path" | "cover_url" | "status">;
  session_count?: number;
  total_minutes?: number;
  last_session_date?: string | null;
}

export interface Attachment {
  id: string;
  user_id: string;
  session_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  caption: string;
  created_at: string;
  signed_url?: string | null;
}

export interface GamingSession {
  id: string;
  user_id: string;
  playthrough_id: string;
  session_date: string;
  duration_minutes: number | null;
  location: string;
  chapter_or_quest: string;
  summary: string;
  important_events: string;
  current_objectives: string;
  notes: string;
  created_at: string;
  updated_at: string;
  attachments?: Attachment[];
  playthrough?: {
    id: string;
    name: string;
    game_id: string;
    game?: {
      id: string;
      title: string;
      platform: string;
    };
  };
}

export interface AiRecapRecord {
  id: string;
  user_id: string;
  playthrough_id: string;
  provider: string;
  model: string;
  prompt_version: string;
  session_count: number;
  last_session_id: string | null;
  recap_json: CatchMeUpRecap;
  created_at: string;
}

export const GAME_STATUS_LABELS: Record<GameStatus, string> = {
  backlog: "Backlog",
  playing: "Currently Playing",
  paused: "Paused",
  completed: "Completed",
  abandoned: "Abandoned",
};

export const PLAYTHROUGH_STATUS_LABELS: Record<PlaythroughStatus, string> = {
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  archived: "Archived",
  abandoned: "Abandoned",
};

export const COMMON_PLATFORMS = [
  "PC",
  "PlayStation 5",
  "PlayStation 4",
  "Xbox Series X|S",
  "Nintendo Switch",
  "Steam Deck",
  "Retro / Emulated",
  "Mobile",
  "Other",
] as const;

export const COMMON_GENRES = [
  "RPG",
  "Action RPG",
  "Action-Adventure",
  "CRPG",
  "JRPG",
  "Strategy",
  "Metroidvania",
  "Survival Horror",
  "Shooter",
  "Simulation",
  "Indie / Narrative",
  "Platformer",
  "Other",
] as const;
