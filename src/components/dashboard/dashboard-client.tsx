import * as React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Compass,
  Gamepad2,
  GitBranch,
  MapPin,
  Plus,
  Sparkles,
} from "lucide-react";
import type { DashboardData } from "@/services/dashboard";
import { formatDate, formatDuration, formatRelativeDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  GameStatusBadge,
  PlaythroughStatusBadge,
} from "@/components/shared/status-badge";
import { SessionFormDialog } from "@/components/sessions/session-form-dialog";
import { GameFormDialog } from "@/components/games/game-form-dialog";

interface DashboardClientProps {
  displayName: string;
  data: DashboardData;
  onRefresh: () => void;
}

export function DashboardClient({
  displayName,
  data,
  onRefresh,
}: DashboardClientProps) {
  const { stats, recentGames, activePlaythroughs, allPlaythroughs, recentSessions } =
    data;
  const [sessionModalOpen, setSessionModalOpen] = React.useState(false);
  const [gameModalOpen, setGameModalOpen] = React.useState(false);

  const hasAnyData =
    stats.totalGames > 0 ||
    stats.activePlaythroughs > 0 ||
    stats.totalSessions > 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
            Gaming Memory Overview
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasAnyData
              ? "Pick up an active playthrough, record a new session, or run Catch Me Up."
              : "Add your first game to begin recording playthroughs, sessions, and grounded AI recaps."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => setGameModalOpen(true)}
            id="dashboard-add-game-btn"
          >
            <Gamepad2 className="h-4 w-4" />
            Add Game
          </Button>
          <Button
            onClick={() => setSessionModalOpen(true)}
            disabled={allPlaythroughs.length === 0}
            id="dashboard-quick-session-btn"
          >
            <Plus className="h-4 w-4" />
            Quick Session
          </Button>
        </div>
      </div>

      <section
        aria-label="Activity summary"
        className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Games in Library</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
            {stats.totalGames}
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Active Playthroughs</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
            {stats.activePlaythroughs}
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Recorded Sessions</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
            {stats.totalSessions}
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Logged Play Time</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
            {stats.totalLoggedMinutes > 0
              ? formatDuration(stats.totalLoggedMinutes)
              : "0m"}
          </p>
        </div>
      </section>

      {!hasAnyData ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6 text-primary" />}
          title="Start building your personal gaming memory"
          description="Register a game you're currently playing or planning to return to, create a playthrough, and log your sessions. Whenever you come back after weeks away, Catch Me Up will remind you where you left off."
          action={
            <Button onClick={() => setGameModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Your First Game
            </Button>
          }
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-primary" />
                  Currently Active Playthroughs
                </h2>
                <Link
                  to="/playthroughs"
                  className="text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  View all
                </Link>
              </div>

              {activePlaythroughs.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center space-y-3">
                    <p className="text-sm text-muted-foreground">
                      No active playthroughs right now.
                    </p>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/playthroughs">Create a Playthrough</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {activePlaythroughs.map((pt) => (
                    <article
                      key={pt.id}
                      className="surface-card rounded-xl p-4 flex flex-col justify-between gap-4 hover:border-white/15 transition-colors"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            {pt.game ? (
                              <p className="truncate text-xs font-medium text-primary">
                                {pt.game.title} · {pt.game.platform}
                              </p>
                            ) : null}
                            <Link
                              to={`/playthroughs/${pt.id}`}
                              className="mt-0.5 block truncate text-base font-semibold text-foreground hover:text-primary transition-colors"
                            >
                              {pt.name}
                            </Link>
                          </div>
                          <PlaythroughStatusBadge status={pt.status} />
                        </div>

                        <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                          {pt.current_chapter ? (
                            <p className="flex items-center gap-1.5 truncate text-secondary-foreground">
                              <Compass className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                              <span className="truncate">
                                {pt.current_chapter}
                              </span>
                            </p>
                          ) : null}
                          {pt.current_location ? (
                            <p className="flex items-center gap-1.5 truncate">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/80" />
                              <span className="truncate">
                                {pt.current_location}
                              </span>
                            </p>
                          ) : null}
                          {pt.current_objective ? (
                            <p className="line-clamp-2 pt-1 text-secondary-foreground/90">
                              {pt.current_objective}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/70">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {pt.last_session_date
                            ? `Last played ${formatRelativeDate(pt.last_session_date)}`
                            : `${pt.session_count ?? 0} sessions`}
                        </span>
                        <Button size="sm" variant="secondary" asChild>
                          <Link to={`/playthroughs/${pt.id}`}>
                            <Sparkles className="h-3.5 w-3.5 text-primary" />
                            Catch Me Up
                          </Link>
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  Recently Recorded Sessions
                </h2>
                <Link
                  to="/journal"
                  className="text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  Open journal
                </Link>
              </div>

              {recentSessions.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center space-y-3">
                    <p className="text-sm text-muted-foreground">
                      No sessions logged yet. Record your first gaming session to start your timeline.
                    </p>
                    {allPlaythroughs.length > 0 ? (
                      <Button
                        size="sm"
                        onClick={() => setSessionModalOpen(true)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Record Session
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {recentSessions.map((session) => (
                    <Link
                      key={session.id}
                      to={`/playthroughs/${session.playthrough_id}`}
                      className="surface-card block rounded-xl p-4 transition-colors hover:border-white/15"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-medium text-foreground">
                          {session.playthrough?.game?.title ?? "Game"}
                          <span className="text-muted-foreground font-normal">
                            {" "}
                            / {session.playthrough?.name ?? "Playthrough"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 font-mono text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(session.session_date)}
                          </span>
                          {session.duration_minutes ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDuration(session.duration_minutes)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-secondary-foreground/90">
                        {session.summary ||
                          session.important_events ||
                          session.current_objectives ||
                          session.notes ||
                          session.chapter_or_quest}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-primary" />
                  Recently Updated Games
                </h2>
                <Link
                  to="/library"
                  className="text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  Library
                </Link>
              </div>

              {recentGames.length === 0 ? (
                <Card>
                  <CardContent className="py-6 text-center text-sm text-muted-foreground">
                    No games added yet.
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {recentGames.map((game) => (
                    <Link
                      key={game.id}
                      to={`/library/${game.id}`}
                      className="surface-card group flex items-center gap-3 rounded-xl p-3 transition-colors hover:border-white/15"
                    >
                      <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md border border-border bg-secondary/50 flex items-center justify-center">
                        {game.cover_url ? (
                          <img
                            src={game.cover_url}
                            alt={game.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Gamepad2 className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                          {game.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {game.platform}
                        </p>
                        <div className="mt-1">
                          <GameStatusBadge status={game.status} />
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="surface-elevated rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                Catch Me Up Assistant
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Open any playthrough and click <strong className="text-foreground">Catch Me Up</strong> to receive a structured, session-cited briefing of what happened, open objectives, and suggested next steps — powered securely through Supabase Edge Functions.
              </p>
            </section>
          </div>
        </div>
      )}

      <GameFormDialog
        open={gameModalOpen}
        onOpenChange={setGameModalOpen}
        onSaved={() => onRefresh()}
      />

      <SessionFormDialog
        open={sessionModalOpen}
        onOpenChange={setSessionModalOpen}
        playthroughs={allPlaythroughs}
        onSaved={() => onRefresh()}
      />
    </div>
  );
}
