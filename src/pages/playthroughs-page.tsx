import * as React from "react";
import { listGameChoices } from "@/services/games";
import { listPlaythroughs } from "@/services/playthroughs";
import type { Game, Playthrough } from "@/types/database";
import { PlaythroughsClient } from "@/components/playthroughs/playthroughs-client";
import { Skeleton } from "@/components/ui/skeleton";

export function PlaythroughsPage() {
  const [playthroughs, setPlaythroughs] = React.useState<Playthrough[] | null>(
    null
  );
  const [games, setGames] = React.useState<
    Array<Pick<Game, "id" | "title" | "platform">>
  >([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([listPlaythroughs(), listGameChoices()])
      .then(([pts, gameList]) => {
        if (cancelled) return;
        setPlaythroughs(pts);
        setGames(gameList);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load playthroughs."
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

  if (!playthroughs) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      </div>
    );
  }

  return <PlaythroughsClient initialPlaythroughs={playthroughs} games={games} />;
}
