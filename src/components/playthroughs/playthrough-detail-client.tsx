import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Compass,
  Flag,
  ImageIcon,
  MapPin,
  Pencil,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type {
  AiRecapRecord,
  Attachment,
  GamingSession,
  Playthrough,
  PlaythroughStatus,
} from "@/types/database";
import { deletePlaythrough, updatePlaythrough } from "@/services/playthroughs";
import { deleteSession } from "@/services/sessions";
import { formatDate, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlaythroughStatusBadge } from "@/components/shared/status-badge";
import { PlaythroughFormDialog } from "@/components/playthroughs/playthrough-form-dialog";
import { SessionFormDialog } from "@/components/sessions/session-form-dialog";
import { SessionCard } from "@/components/sessions/session-card";
import { ScreenshotLightbox } from "@/components/sessions/screenshot-lightbox";
import { CatchMeUpPanel } from "@/components/ai/catch-me-up-panel";

interface PlaythroughDetailClientProps {
  initialPlaythrough: Playthrough;
  initialSessions: GamingSession[];
  initialRecaps: AiRecapRecord[];
}

export function PlaythroughDetailClient({
  initialPlaythrough,
  initialSessions,
  initialRecaps,
}: PlaythroughDetailClientProps) {
  const navigate = useNavigate();
  const [playthrough, setPlaythrough] =
    React.useState<Playthrough>(initialPlaythrough);
  const [sessions, setSessions] =
    React.useState<GamingSession[]>(initialSessions);
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">(
    "newest"
  );
  const [activeTab, setActiveTab] = React.useState("timeline");
  const [highlightedSessionId, setHighlightedSessionId] = React.useState<
    string | null
  >(null);
  const [editRunOpen, setEditRunOpen] = React.useState(false);
  const [sessionDialogOpen, setSessionDialogOpen] = React.useState(false);
  const [editingSession, setEditingSession] =
    React.useState<GamingSession | null>(null);
  const [lightboxAttachment, setLightboxAttachment] =
    React.useState<Attachment | null>(null);

  const orderedSessions = React.useMemo(() => {
    const copy = [...sessions];
    copy.sort((a, b) => {
      const dateCmp = a.session_date.localeCompare(b.session_date);
      if (dateCmp !== 0) return sortOrder === "newest" ? -dateCmp : dateCmp;
      const createdCmp = a.created_at.localeCompare(b.created_at);
      return sortOrder === "newest" ? -createdCmp : createdCmp;
    });
    return copy;
  }, [sessions, sortOrder]);

  const allAttachments = React.useMemo(() => {
    return orderedSessions.flatMap((s) =>
      (s.attachments ?? []).map((att) => ({
        attachment: att,
        sessionDate: s.session_date,
        chapter: s.chapter_or_quest,
      }))
    );
  }, [orderedSessions]);

  const totalMinutes = React.useMemo(
    () => sessions.reduce((acc, s) => acc + (s.duration_minutes ?? 0), 0),
    [sessions]
  );

  function handleJumpToSession(sessionId: string) {
    setActiveTab("timeline");
    setHighlightedSessionId(sessionId);
    window.setTimeout(() => {
      const el = document.getElementById(`session-${sessionId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 60);
    window.setTimeout(() => {
      setHighlightedSessionId((current) =>
        current === sessionId ? null : current
      );
    }, 2400);
  }

  function handleSessionSaved(saved: GamingSession) {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      if (exists) {
        return prev.map((s) => (s.id === saved.id ? saved : s));
      }
      return [saved, ...prev];
    });
    setPlaythrough((prev) => ({
      ...prev,
      current_chapter: saved.chapter_or_quest || prev.current_chapter,
      current_location: saved.location || prev.current_location,
      current_objective: saved.current_objectives || prev.current_objective,
    }));
  }

  async function handleDeleteSession(target: GamingSession) {
    const confirmed = window.confirm(
      `Delete session from ${formatDate(target.session_date)}? Any attached screenshots will also be deleted.`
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

  async function handleArchiveToggle() {
    const nextStatus: PlaythroughStatus =
      playthrough.status === "archived" ? "completed" : "archived";
    try {
      await updatePlaythrough(playthrough.id, { status: nextStatus });
      setPlaythrough((prev) => ({ ...prev, status: nextStatus }));
      toast.success(
        nextStatus === "archived"
          ? "Playthrough archived."
          : "Playthrough restored."
      );
    } catch {
      toast.error("Failed to update playthrough status.");
    }
  }

  async function handleDeletePlaythrough() {
    const confirmed = window.confirm(
      `Delete "${playthrough.name}" and all of its sessions and AI recaps?`
    );
    if (!confirmed) return;

    try {
      await deletePlaythrough(playthrough.id);
      toast.success(`Deleted "${playthrough.name}".`);
      navigate(
        playthrough.game ? `/library/${playthrough.game.id}` : "/playthroughs",
        { replace: true }
      );
    } catch {
      toast.error("Failed to delete playthrough.");
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={
            playthrough.game ? `/library/${playthrough.game.id}` : "/playthroughs"
          }
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {playthrough.game ? playthrough.game.title : "All Playthroughs"}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditRunOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Run
          </Button>
          <Button variant="outline" size="sm" onClick={handleArchiveToggle}>
            <Archive className="h-3.5 w-3.5" />
            {playthrough.status === "archived" ? "Unarchive" : "Archive"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeletePlaythrough}
            className="text-red-400 hover:bg-red-500/10 hover:text-red-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
          <Button
            id="playthrough-add-session-btn"
            size="sm"
            onClick={() => {
              setEditingSession(null);
              setSessionDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Session
          </Button>
        </div>
      </div>

      <section className="surface-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <PlaythroughStatusBadge status={playthrough.status} />
              {playthrough.game ? (
                <span className="rounded-md border border-border bg-secondary/70 px-2 py-0.5 font-mono text-[11px] text-secondary-foreground">
                  {playthrough.game.title} · {playthrough.game.platform}
                </span>
              ) : null}
              {playthrough.difficulty ? (
                <span className="text-xs text-muted-foreground">
                  {playthrough.difficulty}
                </span>
              ) : null}
            </div>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              {playthrough.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Started {formatDate(playthrough.started_at)}
              </span>
              {playthrough.completed_at ? (
                <span>Completed {formatDate(playthrough.completed_at)}</span>
              ) : null}
              <span>
                {sessions.length}{" "}
                {sessions.length === 1 ? "session" : "sessions"}
              </span>
              {totalMinutes > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDuration(totalMinutes)} logged
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3 pt-2 border-t border-border/70">
          <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <Compass className="h-3.5 w-3.5 text-primary" />
              Current Chapter
            </p>
            <p className="mt-1.5 text-sm font-medium text-foreground">
              {playthrough.current_chapter || "Not recorded"}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              Current Location
            </p>
            <p className="mt-1.5 text-sm font-medium text-foreground">
              {playthrough.current_location || "Not recorded"}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <Flag className="h-3.5 w-3.5 text-emerald-400" />
              Current Objective
            </p>
            <p className="mt-1.5 text-sm font-medium text-foreground">
              {playthrough.current_objective || "Not recorded"}
            </p>
          </div>
        </div>

        {playthrough.notes ? (
          <div className="rounded-xl border border-border/70 bg-background/40 p-3.5 text-sm text-secondary-foreground">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Playthrough Notes
            </p>
            <p className="whitespace-pre-wrap">{playthrough.notes}</p>
          </div>
        ) : null}
      </section>

      <CatchMeUpPanel
        playthroughId={playthrough.id}
        sessions={sessions}
        initialRecaps={initialRecaps}
        onJumpToSession={handleJumpToSession}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="timeline">
              <BookOpen className="h-3.5 w-3.5" />
              Session Timeline ({sessions.length})
            </TabsTrigger>
            <TabsTrigger value="screenshots">
              <ImageIcon className="h-3.5 w-3.5" />
              Screenshots ({allAttachments.length})
            </TabsTrigger>
            <TabsTrigger value="notes">
              <StickyNote className="h-3.5 w-3.5" />
              Important Notes
            </TabsTrigger>
          </TabsList>

          {activeTab === "timeline" && sessions.length > 1 ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">Order:</span>
              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(e.target.value as "newest" | "oldest")
                }
                aria-label="Session timeline sort order"
                className="h-8 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Chronological (oldest first)</option>
              </select>
            </div>
          ) : null}
        </div>

        <TabsContent value="timeline" className="space-y-4">
          {orderedSessions.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title="No sessions logged for this playthrough"
              description="Record what happened in your latest session — even a few lines and a screenshot are enough to power Catch Me Up later."
              action={
                <Button
                  onClick={() => {
                    setEditingSession(null);
                    setSessionDialogOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Record First Session
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {orderedSessions.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  highlighted={highlightedSessionId === session.id}
                  onEdit={(s) => {
                    setEditingSession(s);
                    setSessionDialogOpen(true);
                  }}
                  onDelete={handleDeleteSession}
                  onAttachmentAdded={handleAttachmentAdded}
                  onOpenLightbox={(att) => setLightboxAttachment(att)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="screenshots">
          {allAttachments.length === 0 ? (
            <EmptyState
              icon={<ImageIcon className="h-6 w-6" />}
              title="No screenshots attached yet"
              description="Attach screenshots to any session to remember map markers, inventory setups, puzzles, or pivotal story moments."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {allAttachments.map(({ attachment, sessionDate, chapter }) => (
                <button
                  key={attachment.id}
                  type="button"
                  onClick={() => setLightboxAttachment(attachment)}
                  className="surface-card group overflow-hidden rounded-xl text-left transition-colors hover:border-primary/40 cursor-pointer"
                >
                  <div className="aspect-video w-full overflow-hidden bg-secondary/40">
                    {attachment.signed_url ? (
                      <img
                        src={attachment.signed_url}
                        alt={attachment.caption || attachment.file_name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                        Unable to preview
                      </div>
                    )}
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {attachment.caption || attachment.file_name}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground truncate">
                      {formatDate(sessionDate)}
                      {chapter ? ` · ${chapter}` : ""}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="notes" className="space-y-3">
          {orderedSessions.filter(
            (s) => s.important_events || s.notes || s.current_objectives
          ).length === 0 ? (
            <EmptyState
              icon={<StickyNote className="h-6 w-6" />}
              title="No highlighted notes or decisions yet"
              description="As you log important events, objectives, and free-form notes in sessions, they will be gathered here for quick scanning."
            />
          ) : (
            orderedSessions
              .filter(
                (s) => s.important_events || s.notes || s.current_objectives
              )
              .map((s) => (
                <div
                  key={s.id}
                  className="surface-card rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                    <span>
                      {formatDate(s.session_date)}
                      {s.chapter_or_quest ? ` · ${s.chapter_or_quest}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleJumpToSession(s.id)}
                      className="text-primary hover:underline cursor-pointer"
                    >
                      View session
                    </button>
                  </div>
                  {s.important_events ? (
                    <p className="text-sm text-foreground whitespace-pre-wrap">
                      <span className="font-medium text-primary">Events: </span>
                      {s.important_events}
                    </p>
                  ) : null}
                  {s.current_objectives ? (
                    <p className="text-sm text-secondary-foreground whitespace-pre-wrap">
                      <span className="font-medium text-emerald-400">
                        Objectives:{" "}
                      </span>
                      {s.current_objectives}
                    </p>
                  ) : null}
                  {s.notes ? (
                    <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                      {s.notes}
                    </p>
                  ) : null}
                </div>
              ))
          )}
        </TabsContent>
      </Tabs>

      <PlaythroughFormDialog
        open={editRunOpen}
        onOpenChange={setEditRunOpen}
        playthrough={playthrough}
        onSaved={(updated) => {
          setPlaythrough((prev) => ({ ...prev, ...updated }));
        }}
      />

      <SessionFormDialog
        open={sessionDialogOpen}
        onOpenChange={setSessionDialogOpen}
        fixedPlaythroughId={playthrough.id}
        session={editingSession}
        onSaved={handleSessionSaved}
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
