import * as React from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  ArrowRight,
  Clock,
  Compass,
  GitBranch,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  PLAYTHROUGH_STATUS_LABELS,
  type Game,
  type Playthrough,
  type PlaythroughStatus,
} from "@/types/database";
import { deletePlaythrough, updatePlaythrough } from "@/services/playthroughs";
import { formatDate, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PlaythroughStatusBadge } from "@/components/shared/status-badge";
import { PlaythroughFormDialog } from "@/components/playthroughs/playthrough-form-dialog";

interface PlaythroughsClientProps {
  initialPlaythroughs: Playthrough[];
  games: Array<Pick<Game, "id" | "title" | "platform">>;
}

export function PlaythroughsClient({
  initialPlaythroughs,
  games,
}: PlaythroughsClientProps) {
  const [playthroughs, setPlaythroughs] =
    React.useState<Playthrough[]>(initialPlaythroughs);
  const [statusFilter, setStatusFilter] = React.useState<
    PlaythroughStatus | "all"
  >("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Playthrough | null>(null);

  const filtered = React.useMemo(() => {
    if (statusFilter === "all") return playthroughs;
    return playthroughs.filter((p) => p.status === statusFilter);
  }, [playthroughs, statusFilter]);

  function handleSaved(saved: Playthrough) {
    setPlaythroughs((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      if (exists) {
        return prev.map((p) => (p.id === saved.id ? { ...p, ...saved } : p));
      }
      return [{ ...saved, session_count: 0, total_minutes: 0 }, ...prev];
    });
  }

  async function handleArchiveToggle(pt: Playthrough) {
    const nextStatus: PlaythroughStatus =
      pt.status === "archived" ? "completed" : "archived";
    try {
      await updatePlaythrough(pt.id, { status: nextStatus });
      setPlaythroughs((prev) =>
        prev.map((p) => (p.id === pt.id ? { ...p, status: nextStatus } : p))
      );
      toast.success(
        nextStatus === "archived"
          ? `Archived "${pt.name}".`
          : `Restored "${pt.name}" from archive.`
      );
    } catch {
      toast.error("Failed to update playthrough status.");
    }
  }

  async function handleDelete(pt: Playthrough) {
    const confirmed = window.confirm(
      `Delete playthrough "${pt.name}"? All sessions, screenshots, and AI recaps for this run will be permanently removed.`
    );
    if (!confirmed) return;

    try {
      await deletePlaythrough(pt.id);
      setPlaythroughs((prev) => prev.filter((p) => p.id !== pt.id));
      toast.success(`Deleted "${pt.name}".`);
    } catch {
      toast.error("Failed to delete playthrough.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Playthroughs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage individual runs across your games, track current objectives, and archive finished journeys.
          </p>
        </div>
        <Button
          id="playthroughs-new-btn"
          disabled={games.length === 0}
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Playthrough
        </Button>
      </div>

      {games.length === 0 ? (
        <EmptyState
          icon={<GitBranch className="h-6 w-6" />}
          title="Add a game before creating a playthrough"
          description="Playthroughs belong to a game in your library. Register a title first, then start as many runs as you want."
          action={
            <Button asChild>
              <Link to="/library">Go to Game Library</Link>
            </Button>
          }
        />
      ) : playthroughs.length === 0 ? (
        <EmptyState
          icon={<GitBranch className="h-6 w-6" />}
          title="No playthroughs recorded yet"
          description="Create your first playthrough to separate story choices, difficulty settings, current objectives, and AI memory per run."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create First Playthrough
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === "all"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              All ({playthroughs.length})
            </button>
            {(
              Object.keys(PLAYTHROUGH_STATUS_LABELS) as PlaythroughStatus[]
            ).map((status) => {
              const count = playthroughs.filter(
                (p) => p.status === status
              ).length;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    statusFilter === status
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/70 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {PLAYTHROUGH_STATUS_LABELS[status]} ({count})
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<GitBranch className="h-6 w-6" />}
              title="No playthroughs with this status"
              description="Try another filter or create a new playthrough."
              action={
                <Button
                  variant="outline"
                  onClick={() => setStatusFilter("all")}
                >
                  Show all playthroughs
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((pt) => (
                <article
                  key={pt.id}
                  className="surface-card rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-white/15"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {pt.game ? (
                          <Link
                            to={`/library/${pt.game.id}`}
                            className="text-xs font-medium text-primary hover:underline underline-offset-4"
                          >
                            {pt.game.title} · {pt.game.platform}
                          </Link>
                        ) : null}
                        <Link
                          to={`/playthroughs/${pt.id}`}
                          className="mt-1 block text-lg font-semibold text-foreground hover:text-primary transition-colors truncate"
                        >
                          {pt.name}
                        </Link>
                      </div>
                      <PlaythroughStatusBadge status={pt.status} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {pt.difficulty ? <span>Difficulty: {pt.difficulty}</span> : null}
                      <span>Started {formatDate(pt.started_at)}</span>
                      {pt.completed_at ? (
                        <span>Finished {formatDate(pt.completed_at)}</span>
                      ) : null}
                    </div>

                    <div className="mt-4 space-y-1.5 rounded-lg border border-border/70 bg-background/45 p-3 text-xs">
                      <p className="flex items-center gap-2 text-secondary-foreground">
                        <Compass className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                        <span className="truncate">
                          {pt.current_chapter || "No chapter recorded yet"}
                        </span>
                      </p>
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                        <span className="truncate">
                          {pt.current_location || "Location not recorded"}
                        </span>
                      </p>
                      {pt.current_objective ? (
                        <p className="pt-1 text-secondary-foreground/90 line-clamp-2">
                          <span className="text-muted-foreground">Objective: </span>
                          {pt.current_objective}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                      <span>
                        {pt.session_count ?? 0}{" "}
                        {(pt.session_count ?? 0) === 1 ? "session" : "sessions"}
                      </span>
                      {pt.total_minutes ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(pt.total_minutes)}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditing(pt);
                          setDialogOpen(true);
                        }}
                        title="Edit playthrough"
                        aria-label={`Edit ${pt.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleArchiveToggle(pt)}
                        title={
                          pt.status === "archived"
                            ? "Unarchive playthrough"
                            : "Archive playthrough"
                        }
                        aria-label={`Archive ${pt.name}`}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-red-400"
                        onClick={() => handleDelete(pt)}
                        title="Delete playthrough"
                        aria-label={`Delete ${pt.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="secondary" asChild className="ml-1">
                        <Link to={`/playthroughs/${pt.id}`}>
                          Open
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <PlaythroughFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        games={games}
        playthrough={editing}
        onSaved={handleSaved}
      />
    </div>
  );
}
