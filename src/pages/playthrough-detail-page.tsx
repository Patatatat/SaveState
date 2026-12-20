import * as React from "react";
import { useParams } from "react-router-dom";
import { getPlaythroughById } from "@/services/playthroughs";
import { listSessions } from "@/services/sessions";
import { listRecapsForPlaythrough } from "@/services/recaps";
import type {
  AiRecapRecord,
  GamingSession,
  Playthrough,
} from "@/types/database";
import { PlaythroughDetailClient } from "@/components/playthroughs/playthrough-detail-client";
import { NotFoundPage } from "@/pages/not-found-page";
import { Skeleton } from "@/components/ui/skeleton";

export function PlaythroughDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = React.useState(true);
  const [playthrough, setPlaythrough] = React.useState<Playthrough | null>(
    null
  );
  const [sessions, setSessions] = React.useState<GamingSession[]>([]);
  const [recaps, setRecaps] = React.useState<AiRecapRecord[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    let cancelled = false;

    async function load() {
      try {
        const pt = await getPlaythroughById(id!);
        if (cancelled) return;
        if (!pt) {
          setPlaythrough(null);
          setLoading(false);
          return;
        }
        const [sessionList, recapList] = await Promise.all([
          listSessions({ playthroughId: pt.id, limit: 200 }),
          listRecapsForPlaythrough(pt.id),
        ]);
        if (cancelled) return;
        setPlaythrough(pt);
        setSessions(sessionList);
        setRecaps(recapList);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load playthrough."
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
        <Skeleton className="h-52" />
        <Skeleton className="h-64" />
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

  if (!playthrough) {
    return <NotFoundPage />;
  }

  return (
    <PlaythroughDetailClient
      key={playthrough.id}
      initialPlaythrough={playthrough}
      initialSessions={sessions}
      initialRecaps={recaps}
    />
  );
}
