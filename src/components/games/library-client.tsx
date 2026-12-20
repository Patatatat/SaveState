import * as React from "react";
import { Link } from "react-router-dom";
import {
  Gamepad2,
  GitBranch,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  GAME_STATUS_LABELS,
  type Game,
  type GameStatus,
} from "@/types/database";
import { deleteGame } from "@/services/games";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { GameStatusBadge } from "@/components/shared/status-badge";
import { GameFormDialog } from "@/components/games/game-form-dialog";

interface LibraryClientProps {
  initialGames: Game[];
}

export function LibraryClient({ initialGames }: LibraryClientProps) {
  const [games, setGames] = React.useState<Game[]>(initialGames);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<GameStatus | "all">(
    "all"
  );
  const [platformFilter, setPlatformFilter] = React.useState<string>("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingGame, setEditingGame] = React.useState<Game | null>(null);

  const platforms = React.useMemo(() => {
    const set = new Set(games.map((g) => g.platform));
    return Array.from(set).sort();
  }, [games]);

  const filteredGames = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return games.filter((g) => {
      if (statusFilter !== "all" && g.status !== statusFilter) return false;
      if (platformFilter !== "all" && g.platform !== platformFilter) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.platform.toLowerCase().includes(q) &&
        !g.genre.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [games, search, statusFilter, platformFilter]);

  function handleSaved(saved: Game) {
    setGames((prev) => {
      const exists = prev.some((g) => g.id === saved.id);
      if (exists) {
        return prev.map((g) => (g.id === saved.id ? { ...g, ...saved } : g));
      }
      return [{ ...saved, playthrough_count: 0 }, ...prev];
    });
  }

  async function handleDelete(game: Game) {
    const confirmed = window.confirm(
      `Remove "${game.title}"? This also deletes its playthroughs, sessions, and screenshots.`
    );
    if (!confirmed) return;

    try {
      await deleteGame(game.id, game.cover_storage_path);
      setGames((prev) => prev.filter((g) => g.id !== game.id));
      toast.success(`Removed "${game.title}".`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to remove game."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Game Library
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Register titles from any platform and manage multiple playthroughs per game.
          </p>
        </div>
        <Button
          id="library-add-game-btn"
          onClick={() => {
            setEditingGame(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Game
        </Button>
      </div>

      {games.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              All ({games.length})
            </button>
            {(Object.keys(GAME_STATUS_LABELS) as GameStatus[]).map((status) => {
              const count = games.filter((g) => g.status === status).length;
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
                  {GAME_STATUS_LABELS[status]} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {platforms.length > 1 ? (
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                aria-label="Filter by platform"
                className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/60"
              >
                <option value="all">All platforms</option>
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            ) : null}

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Filter library..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9 text-xs"
              />
            </div>
          </div>
        </div>
      ) : null}

      {games.length === 0 ? (
        <EmptyState
          icon={<Gamepad2 className="h-6 w-6" />}
          title="Your game library is empty"
          description="Add your first game manually — whether it's on PC, PlayStation, Switch, Steam Deck, or a retro console — then start a playthrough to begin logging sessions."
          action={
            <Button
              onClick={() => {
                setEditingGame(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add your first game
            </Button>
          }
        />
      ) : filteredGames.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching games"
          description="Try clearing your search or switching status and platform filters."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPlatformFilter("all");
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredGames.map((game) => (
            <article
              key={game.id}
              className="surface-card group flex flex-col overflow-hidden rounded-xl transition-colors hover:border-white/15"
            >
              <Link
                to={`/library/${game.id}`}
                className="relative aspect-[16/10] w-full overflow-hidden bg-secondary/50 border-b border-border/70 block"
              >
                {game.cover_url ? (
                  <img
                    src={game.cover_url}
                    alt={`${game.title} cover art`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#12161e] text-muted-foreground/60 px-4 text-center">
                    <Gamepad2 className="h-7 w-7 mb-2 opacity-60" />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      {game.platform}
                    </span>
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <GameStatusBadge status={game.status} />
                </div>
              </Link>

              <div className="flex flex-1 flex-col p-4">
                <Link to={`/library/${game.id}`} className="group/title">
                  <h2 className="line-clamp-1 text-base font-semibold text-foreground group-hover/title:text-primary transition-colors">
                    {game.title}
                  </h2>
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">
                  {game.platform}
                  {game.genre ? ` · ${game.genre}` : ""}
                </p>

                <div className="mt-auto pt-4 flex items-center justify-between border-t border-border/60 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <GitBranch className="h-3.5 w-3.5" />
                    {game.playthrough_count ?? 0}{" "}
                    {(game.playthrough_count ?? 0) === 1 ? "run" : "runs"}
                  </span>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => {
                        setEditingGame(game);
                        setDialogOpen(true);
                      }}
                      aria-label={`Edit ${game.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 hover:text-red-400"
                      onClick={() => handleDelete(game)}
                      aria-label={`Delete ${game.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground/75">
                  Updated {formatDate(game.updated_at)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <GameFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        game={editingGame}
        onSaved={handleSaved}
      />
    </div>
  );
}
