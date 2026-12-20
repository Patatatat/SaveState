import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Compass,
  Gamepad2,
  GitBranch,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  GAME_STATUS_LABELS,
  type Game,
  type GameStatus,
  type GamingSession,
  type Playthrough,
} from "@/types/database";
import { deleteGame, updateGame, uploadGameCover } from "@/services/games";
import { formatDate, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  GameStatusBadge,
  PlaythroughStatusBadge,
} from "@/components/shared/status-badge";
import { GameFormDialog } from "@/components/games/game-form-dialog";
import { PlaythroughFormDialog } from "@/components/playthroughs/playthrough-form-dialog";

interface GameDetailClientProps {
  initialGame: Game;
  initialPlaythroughs: Playthrough[];
  recentSessions: GamingSession[];
}

export function GameDetailClient({
  initialGame,
  initialPlaythroughs,
  recentSessions,
}: GameDetailClientProps) {
  const navigate = useNavigate();
  const [game, setGame] = React.useState<Game>(initialGame);
  const [playthroughs, setPlaythroughs] =
    React.useState<Playthrough[]>(initialPlaythroughs);
  const [editGameOpen, setEditGameOpen] = React.useState(false);
  const [newPlaythroughOpen, setNewPlaythroughOpen] = React.useState(false);
  const [uploadingCover, setUploadingCover] = React.useState(false);

  async function handleStatusChange(newStatus: GameStatus) {
    const previous = game.status;
    setGame((prev) => ({ ...prev, status: newStatus }));
    try {
      await updateGame(game.id, { status: newStatus });
      toast.success(`Status set to ${GAME_STATUS_LABELS[newStatus]}.`);
    } catch {
      setGame((prev) => ({ ...prev, status: previous }));
      toast.error("Failed to update status.");
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const data = await uploadGameCover(
        game.id,
        file,
        game.cover_storage_path
      );
      setGame((prev) => ({
        ...prev,
        cover_storage_path: data.cover_storage_path,
        cover_url: data.cover_url,
      }));
      toast.success("Cover image updated.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Cover upload failed."
      );
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  }

  async function handleDeleteGame() {
    const confirmed = window.confirm(
      `Remove "${game.title}"? All playthroughs, sessions, screenshots, and AI recaps for this game will be deleted permanently.`
    );
    if (!confirmed) return;

    try {
      await deleteGame(game.id, game.cover_storage_path);
      toast.success(`Removed "${game.title}".`);
      navigate("/library", { replace: true });
    } catch {
      toast.error("Failed to delete game.");
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/library"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Game Library
        </Link>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditGameOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeleteGame}
            className="text-red-400 hover:bg-red-500/10 hover:text-red-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </Button>
        </div>
      </div>

      <section className="surface-card rounded-2xl p-6">
        <div className="grid gap-6 md:grid-cols-[190px_1fr]">
          <div className="space-y-2.5">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-border bg-secondary/40">
              {game.cover_url ? (
                <img
                  src={game.cover_url}
                  alt={`${game.title} cover`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-muted-foreground">
                  <Gamepad2 className="h-9 w-9 mb-2 opacity-60" />
                  <span className="text-xs">No cover art</span>
                </div>
              )}
            </div>
            <label className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-accent transition-colors">
              {uploadingCover ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <ImagePlus className="h-3.5 w-3.5" />
                  {game.cover_url ? "Replace cover" : "Upload cover"}
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleCoverUpload}
                disabled={uploadingCover}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex flex-col justify-between space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <GameStatusBadge status={game.status} />
                <span className="rounded-md border border-border bg-secondary/70 px-2 py-0.5 font-mono text-[11px] text-secondary-foreground">
                  {game.platform}
                </span>
                {game.genre ? (
                  <span className="text-xs text-muted-foreground">
                    {game.genre}
                  </span>
                ) : null}
                {game.release_year ? (
                  <span className="font-mono text-xs text-muted-foreground">
                    {game.release_year}
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
                {game.title}
              </h1>
              {game.developer ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  Developed by {game.developer}
                </p>
              ) : null}

              {game.notes ? (
                <p className="mt-4 whitespace-pre-wrap text-sm text-secondary-foreground/90 leading-relaxed max-w-2xl">
                  {game.notes}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/70">
              <div className="w-48">
                <Select
                  value={game.status}
                  onValueChange={(v) => handleStatusChange(v as GameStatus)}
                >
                  <SelectTrigger aria-label="Overall game status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(GAME_STATUS_LABELS) as GameStatus[]).map(
                      (s) => (
                        <SelectItem key={s} value={s}>
                          {GAME_STATUS_LABELS[s]}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>

              <Button
                id="game-detail-new-playthrough-btn"
                onClick={() => setNewPlaythroughOpen(true)}
              >
                <Plus className="h-4 w-4" />
                New Playthrough
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Playthroughs ({playthroughs.length})
            </h2>
            <p className="text-sm text-muted-foreground">
              Each run maintains its own journal history and Catch Me Up memory.
            </p>
          </div>
        </div>

        {playthroughs.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="h-6 w-6" />}
            title="No playthroughs yet"
            description={`Create a playthrough for ${game.title} to start recording sessions, progress markers, screenshots, and AI recaps.`}
            action={
              <Button onClick={() => setNewPlaythroughOpen(true)}>
                <Plus className="h-4 w-4" />
                Create First Playthrough
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {playthroughs.map((pt) => (
              <Link
                key={pt.id}
                to={`/playthroughs/${pt.id}`}
                className="surface-card group rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-primary/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                        {pt.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {pt.difficulty ? `${pt.difficulty} · ` : ""}
                        Started {formatDate(pt.started_at)}
                      </p>
                    </div>
                    <PlaythroughStatusBadge status={pt.status} />
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                    {pt.current_chapter ? (
                      <p className="flex items-center gap-2">
                        <Compass className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                        <span className="truncate text-secondary-foreground">
                          {pt.current_chapter}
                        </span>
                      </p>
                    ) : null}
                    {pt.current_location ? (
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                        <span className="truncate">{pt.current_location}</span>
                      </p>
                    ) : null}
                    {pt.current_objective ? (
                      <p className="line-clamp-2 pt-1 text-secondary-foreground/90">
                        Objective: {pt.current_objective}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono">
                    {pt.session_count ?? 0}{" "}
                    {(pt.session_count ?? 0) === 1 ? "session" : "sessions"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-primary font-medium">
                    Open run
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">
          Recent Activity
        </h2>
        {recentSessions.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No gaming sessions have been logged for {game.title} yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {recentSessions.map((session) => (
              <Card key={session.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" />
                      <Link
                        to={`/playthroughs/${session.playthrough_id}`}
                        className="hover:text-primary transition-colors"
                      >
                        {session.playthrough?.name ?? "Playthrough"}
                      </Link>
                      {session.chapter_or_quest ? (
                        <span className="text-muted-foreground font-normal">
                          · {session.chapter_or_quest}
                        </span>
                      ) : null}
                    </CardTitle>
                    <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(session.session_date)}
                      </span>
                      {session.duration_minutes ? (
                        <span>{formatDuration(session.duration_minutes)}</span>
                      ) : null}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <p className="line-clamp-2 text-secondary-foreground/90">
                    {session.summary ||
                      session.important_events ||
                      session.notes ||
                      session.current_objectives}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <GameFormDialog
        open={editGameOpen}
        onOpenChange={setEditGameOpen}
        game={game}
        onSaved={(updated) => {
          setGame((prev) => ({ ...prev, ...updated }));
        }}
      />

      <PlaythroughFormDialog
        open={newPlaythroughOpen}
        onOpenChange={setNewPlaythroughOpen}
        fixedGameId={game.id}
        onSaved={(created) => {
          setPlaythroughs((prev) => [{ ...created, session_count: 0 }, ...prev]);
        }}
      />
    </div>
  );
}
