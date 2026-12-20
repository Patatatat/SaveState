import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import type { Attachment, GamingSession, Playthrough } from "@/types/database";
import { deleteSession } from "@/services/sessions";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { SessionCard } from "@/components/sessions/session-card";
import { SessionFormDialog } from "@/components/sessions/session-form-dialog";
import { ScreenshotLightbox } from "@/components/sessions/screenshot-lightbox";

interface JournalClientProps {
  initialSessions: GamingSession[];
  playthroughs: Array<Pick<Playthrough, "id" | "name" | "game_id" | "game">>;
}

export function JournalClient({
  initialSessions,
  playthroughs,
}: JournalClientProps) {
  const [searchParams] = useSearchParams();
  const [sessions, setSessions] =
    React.useState<GamingSession[]>(initialSessions);
  const [playthroughFilter, setPlaythroughFilter] = React.useState("all");
  const [query, setQuery] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(
    () => searchParams.get("compose") === "1" && playthroughs.length > 0
  );
  const [editingSession, setEditingSession] =
    React.useState<GamingSession | null>(null);
  const [lightboxAttachment, setLightboxAttachment] =
    React.useState<Attachment | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      if (
        playthroughFilter !== "all" &&
        s.playthrough_id !== playthroughFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        s.summary,
        s.important_events,
        s.current_objectives,
        s.notes,
        s.location,
        s.chapter_or_quest,
        s.playthrough?.name,
        s.playthrough?.game?.title,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sessions, playthroughFilter, query]);

  function handleSaved(saved: GamingSession) {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      if (exists) {
        return prev.map((s) => (s.id === saved.id ? { ...s, ...saved } : s));
      }
      return [saved, ...prev];
    });
  }

  async function handleDelete(target: GamingSession) {
    const confirmed = window.confirm(
      `Delete session from ${formatDate(target.session_date)}?`
    );
    if (!confirmed) return;

    try {
      await deleteSession(target);
      setSessions((prev) => prev.filter((s) => s.id !== target.id));
      toast.success("Session deleted.");
    } catch {
      toast.error("Failed to delete session.");
    }
  }

  function handleAttachmentAdded(sessionId: string, attachment: Attachment) {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, attachments: [...(s.attachments ?? []), attachment] }
          : s
      )
    );
  }

  function handleAttachmentUpdated(updated: Attachment) {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === updated.session_id
          ? {
              ...s,
              attachments: (s.attachments ?? []).map((a) =>
                a.id === updated.id ? updated : a
              ),
            }
          : s
      )
    );
    setLightboxAttachment(updated);
  }

  function handleAttachmentDeleted(attachmentId: string, sessionId: string) {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              attachments: (s.attachments ?? []).filter(
                (a) => a.id !== attachmentId
              ),
            }
          : s
      )
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Gaming Journal
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your chronological archive of every gaming session, decision, objective, and screenshot.
          </p>
        </div>

        <Button
          id="journal-record-session-btn"
          disabled={playthroughs.length === 0}
          onClick={() => {
            setEditingSession(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Record Session
        </Button>
      </div>

      {playthroughs.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Start a playthrough to begin journaling"
          description="Every gaming session belongs to a specific playthrough so your history and AI recaps never mix runs together."
          action={
            <Button asChild>
              <Link to="/playthroughs">Create a Playthrough</Link>
            </Button>
          }
        />
      ) : (
        <>
          {sessions.length > 0 ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <select
                value={playthroughFilter}
                onChange={(e) => setPlaythroughFilter(e.target.value)}
                aria-label="Filter journal by playthrough"
                className="h-9 rounded-lg border border-input bg-card px-3 text-xs text-foreground sm:max-w-xs"
              >
                <option value="all">All playthroughs ({sessions.length})</option>
                {playthroughs.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.game ? `${pt.game.title} — ` : ""}
                    {pt.name}
                  </option>
                ))}
              </select>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Filter notes, quests, objectives..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>
          ) : null}

          {sessions.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title="No sessions recorded yet"
              description="Capture what happened after you finish playing — a quick sentence, your current location, or a screenshot is all it takes."
              action={
                <Button
                  onClick={() => {
                    setEditingSession(null);
                    setDialogOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Record First Session
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No matching journal entries"
              description="Try clearing your search filter or choosing another playthrough."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setPlaythroughFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  showPlaythroughLink
                  onEdit={(s) => {
                    setEditingSession(s);
                    setDialogOpen(true);
                  }}
                  onDelete={handleDelete}
                  onAttachmentAdded={handleAttachmentAdded}
                  onOpenLightbox={(att) => setLightboxAttachment(att)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <SessionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        playthroughs={playthroughs}
        session={editingSession}
        onSaved={handleSaved}
      />

      <ScreenshotLightbox
        attachment={lightboxAttachment}
        onClose={() => setLightboxAttachment(null)}
        onUpdated={handleAttachmentUpdated}
        onDeleted={handleAttachmentDeleted}
      />
    </div>
  );
}
