import * as React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  BookOpen,
  Gamepad2,
  GitBranch,
  Loader2,
  Search as SearchIcon,
} from "lucide-react";
import {
  searchArchive,
  type SearchGame,
  type SearchPlaythrough,
  type SearchSession,
} from "@/services/search";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import {
  GameStatusBadge,
  PlaythroughStatusBadge,
} from "@/components/shared/status-badge";

export function SearchClient() {
  const [searchParams] = useSearchParams();
  const activeQuery = (searchParams.get("q") ?? "").trim();

  return <SearchClientInner key={activeQuery} activeQuery={activeQuery} />;
}

function SearchClientInner({ activeQuery }: { activeQuery: string }) {
  const navigate = useNavigate();
  const [input, setInput] = React.useState(activeQuery);
  const [loading, setLoading] = React.useState(Boolean(activeQuery));
  const [error, setError] = React.useState<string | null>(null);
  const [games, setGames] = React.useState<SearchGame[]>([]);
  const [playthroughs, setPlaythroughs] = React.useState<SearchPlaythrough[]>(
    []
  );
  const [sessions, setSessions] = React.useState<SearchSession[]>([]);

  React.useEffect(() => {
    if (!activeQuery) return;
    let cancelled = false;

    searchArchive(activeQuery)
      .then((res) => {
        if (cancelled) return;
        setGames(res.games);
        setPlaythroughs(res.playthroughs);
        setSessions(res.sessions);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Search failed.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeQuery]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = input.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  }

  const totalCount = games.length + playthroughs.length + sessions.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Search Archive
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search across your game titles, playthroughs, session notes, and recorded objectives.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 max-w-xl">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="search-page-input"
            type="search"
            placeholder="e.g. Moonrise, sword key, boss weakness, Elden Ring..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </Button>
      </form>

      {error ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {!activeQuery ? (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" />}
          title="Search across your gaming memory"
          description="Enter a game title, character name, location, quest, objective, or note keyword to locate matching entries."
        />
      ) : loading ? (
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded-xl bg-secondary/50" />
          <div className="h-20 animate-pulse rounded-xl bg-secondary/50" />
          <div className="h-20 animate-pulse rounded-xl bg-secondary/50" />
        </div>
      ) : totalCount === 0 ? (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" />}
          title={`No matches for "${activeQuery}"`}
          description="Try a shorter keyword, a game title, or a phrase from one of your session notes."
        />
      ) : (
        <div className="space-y-7">
          <p className="text-xs font-mono text-muted-foreground">
            Found {totalCount} {totalCount === 1 ? "result" : "results"} for &ldquo;{activeQuery}&rdquo;
          </p>

          {games.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 text-primary" />
                Games ({games.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {games.map((g) => (
                  <Link
                    key={g.id}
                    to={`/library/${g.id}`}
                    className="surface-card rounded-xl p-4 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-foreground">{g.title}</p>
                      <GameStatusBadge status={g.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {g.platform}
                      {g.genre ? ` · ${g.genre}` : ""}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {playthroughs.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-primary" />
                Playthroughs ({playthroughs.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {playthroughs.map((pt) => (
                  <Link
                    key={pt.id}
                    to={`/playthroughs/${pt.id}`}
                    className="surface-card rounded-xl p-4 hover:border-primary/40 transition-colors space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {pt.game ? (
                          <p className="text-xs text-primary">{pt.game.title}</p>
                        ) : null}
                        <p className="font-medium text-foreground">{pt.name}</p>
                      </div>
                      <PlaythroughStatusBadge status={pt.status} />
                    </div>
                    {pt.current_objective ? (
                      <p className="line-clamp-2 text-xs text-secondary-foreground">
                        Objective: {pt.current_objective}
                      </p>
                    ) : null}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {sessions.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                Journal Sessions &amp; Objectives ({sessions.length})
              </h2>
              <div className="space-y-3">
                {sessions.map((s) => (
                  <Link
                    key={s.id}
                    to={`/playthroughs/${s.playthrough_id}`}
                    className="surface-card block rounded-xl p-4 hover:border-primary/40 transition-colors space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground">
                        {s.playthrough?.game?.title ?? "Game"} /{" "}
                        <span className="text-primary">
                          {s.playthrough?.name ?? "Playthrough"}
                        </span>
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {formatDate(s.session_date)}
                        {s.location ? ` · ${s.location}` : ""}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-sm text-secondary-foreground">
                      {s.summary ||
                        s.important_events ||
                        s.current_objectives ||
                        s.notes ||
                        s.chapter_or_quest}
                    </p>
                    {s.current_objectives ? (
                      <p className="line-clamp-1 text-xs text-emerald-400">
                        Objective: {s.current_objectives}
                      </p>
                    ) : null}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
