import * as React from "react";
import { listGames } from "@/services/games";
import type { Game } from "@/types/database";
import { LibraryClient } from "@/components/games/library-client";
import { Skeleton } from "@/components/ui/skeleton";

export function LibraryPage() {
  const [games, setGames] = React.useState<Game[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    listGames()
      .then((res) => {
        if (!cancelled) setGames(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load game library."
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

  if (!games) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return <LibraryClient initialGames={games} />;
}
