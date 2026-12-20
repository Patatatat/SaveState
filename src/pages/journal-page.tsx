import * as React from "react";
import { listPlaythroughs } from "@/services/playthroughs";
import { listSessions } from "@/services/sessions";
import type { GamingSession, Playthrough } from "@/types/database";
import { JournalClient } from "@/components/sessions/journal-client";
import { Skeleton } from "@/components/ui/skeleton";

export function JournalPage() {
  const [sessions, setSessions] = React.useState<GamingSession[] | null>(null);
  const [playthroughs, setPlaythroughs] = React.useState<
    Array<Pick<Playthrough, "id" | "name" | "game_id" | "game">>
  >([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([listSessions({ limit: 100 }), listPlaythroughs()])
      .then(([sessionList, ptList]) => {
        if (cancelled) return;
        setSessions(sessionList);
        setPlaythroughs(
          ptList.map((p) => ({
            id: p.id,
            name: p.name,
            game_id: p.game_id,
            game: p.game,
          }))
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load journal."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
        {error}
      </div>
    );
  }

  if (!sessions) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
    );
  }

  return <JournalClient initialSessions={sessions} playthroughs={playthroughs} />;
}
