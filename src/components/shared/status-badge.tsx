import { Badge } from "@/components/ui/badge";
import {
  GAME_STATUS_LABELS,
  PLAYTHROUGH_STATUS_LABELS,
  type GameStatus,
  type PlaythroughStatus,
} from "@/types/database";

const GAME_STATUS_VARIANT: Record<
  GameStatus,
  "default" | "secondary" | "success" | "warning" | "info" | "destructive" | "muted"
> = {
  playing: "success",
  backlog: "info",
  paused: "warning",
  completed: "default",
  abandoned: "destructive",
};

const PLAYTHROUGH_STATUS_VARIANT: Record<
  PlaythroughStatus,
  "default" | "secondary" | "success" | "warning" | "info" | "destructive" | "muted"
> = {
  active: "success",
  paused: "warning",
  completed: "default",
  archived: "muted",
  abandoned: "destructive",
};

export function GameStatusBadge({ status }: { status: GameStatus }) {
  return (
    <Badge variant={GAME_STATUS_VARIANT[status] ?? "secondary"}>
      {GAME_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function PlaythroughStatusBadge({ status }: { status: PlaythroughStatus }) {
  return (
    <Badge variant={PLAYTHROUGH_STATUS_VARIANT[status] ?? "secondary"}>
      {PLAYTHROUGH_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
