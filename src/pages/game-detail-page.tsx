import * as React from "react";
import { useParams } from "react-router-dom";
import { getGameById } from "@/services/games";
import { listPlaythroughs } from "@/services/playthroughs";
import { listSessions } from "@/services/sessions";
import type { Game, GamingSession, Playthrough } from "@/types/database";
import { GameDetailClient } from "@/components/games/game-detail-client";
import { NotFoundPage } from "@/pages/not-found-page";
import { Skeleton } from "@/components/ui/skeleton";

export function GameDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = React.useState(true);
  const [game, setGame] = React.useState<Game | null>(null);
  const [playthroughs, setPlaythroughs] = React.useState<Playthrough[]>([]);
  const [recentSessions, setRecentSessions] = React.useState<GamingSession[]>(
    []
  );
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    async function load() {
      try {
        const fetchedGame = await getGameById(id!);
        if (cancelled) return;
        if (!fetchedGame) {
          setGame(null);
          setLoading(false);
          return;
        }
        const pts = await listPlaythroughs(fetchedGame.id);
        const sessions = await listSessions({
          playthroughIds: pts.map((p) => p.id),
          limit: 8,
        });
        if (cancelled) return;
        setGame(fetchedGame);
        setPlaythroughs(pts);
        setRecentSessions(sessions);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load game."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-64" />
        <Skeleton className="h-44" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
        {error}
      </div>
    );
  }

  if (!game) {
    return <NotFoundPage />;
  }

  return (
    <GameDetailClient
      key={game.id}
      initialGame={game}
      initialPlaythroughs={playthroughs}
      recentSessions={recentSessions}
    />
  );
}
