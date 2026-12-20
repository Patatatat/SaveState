import * as React from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  Compass,
  Flag,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Attachment, GamingSession } from "@/types/database";
import { uploadSessionScreenshot } from "@/services/attachments";
import { formatDate, formatDuration, shortSessionCode } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SessionCardProps {
  session: GamingSession;
  showPlaythroughLink?: boolean;
  highlighted?: boolean;
  onEdit: (session: GamingSession) => void;
  onDelete: (session: GamingSession) => void;
  onAttachmentAdded: (sessionId: string, attachment: Attachment) => void;
  onOpenLightbox: (attachment: Attachment) => void;
}

export function SessionCard({
  session,
  showPlaythroughLink = false,
  highlighted = false,
  onEdit,
  onDelete,
  onAttachmentAdded,
  onOpenLightbox,
}: SessionCardProps) {
  const [uploading, setUploading] = React.useState(false);

  async function handleQuickUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setUploading(true);
    try {
      let uploadedCount = 0;
      for (const file of files) {
        try {
          const att = await uploadSessionScreenshot(session.id, file);
          onAttachmentAdded(session.id, att);
          uploadedCount += 1;
        } catch (err) {
          toast.error(
            err instanceof Error
              ? err.message
              : `Upload failed for ${file.name}.`
          );
        }
      }
      if (uploadedCount > 0) {
        toast.success(
          uploadedCount === 1
            ? "Screenshot uploaded."
            : `${uploadedCount} screenshots uploaded.`
        );
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  const attachments = session.attachments ?? [];

  return (
    <article
      id={`session-${session.id}`}
      className={`surface-card rounded-xl p-5 transition-all ${
        highlighted ? "session-cited-highlight border-primary/60" : ""
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          {showPlaythroughLink && session.playthrough ? (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {session.playthrough.game ? (
                <Link
                  to={`/library/${session.playthrough.game.id}`}
                  className="font-medium text-primary hover:underline underline-offset-4"
                >
                  {session.playthrough.game.title}
                </Link>
              ) : null}
              <span className="text-muted-foreground">/</span>
              <Link
                to={`/playthroughs/${session.playthrough.id}`}
                className="text-secondary-foreground hover:text-primary transition-colors"
              >
                {session.playthrough.name}
              </Link>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
            <Badge variant="muted" className="font-mono text-[10px]">
              {shortSessionCode(session.id)}
            </Badge>
            <span className="inline-flex items-center gap-1 font-mono text-secondary-foreground">
              <Calendar className="h-3.5 w-3.5 text-primary/80" />
              {formatDate(session.session_date)}
            </span>
            {session.duration_minutes ? (
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(session.duration_minutes)}
              </span>
            ) : null}
            {session.chapter_or_quest ? (
              <span className="inline-flex items-center gap-1 text-secondary-foreground">
                <Compass className="h-3.5 w-3.5 text-primary/80" />
                {session.chapter_or_quest}
              </span>
            ) : null}
            {session.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-primary/80" />
                {session.location}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <label
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            title="Attach screenshot"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Screenshot</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              onChange={handleQuickUpload}
              disabled={uploading}
              className="sr-only"
            />
          </label>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onEdit(session)}
            aria-label="Edit session"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 hover:text-red-400"
            onClick={() => onDelete(session)}
            aria-label="Delete session"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-3 text-sm leading-relaxed">
        {session.summary ? (
          <p className="whitespace-pre-wrap text-foreground/95">
            {session.summary}
          </p>
        ) : null}

        {session.important_events ? (
          <div className="rounded-lg border border-border/70 bg-background/45 p-3">
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-primary">
              <Sparkles className="h-3 w-3" />
              Important Events &amp; Decisions
            </p>
            <p className="whitespace-pre-wrap text-sm text-secondary-foreground">
              {session.important_events}
            </p>
          </div>
        ) : null}

        {session.current_objectives ? (
          <div className="rounded-lg border border-border/70 bg-background/45 p-3">
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-emerald-400">
              <Flag className="h-3 w-3" />
              Objectives
            </p>
            <p className="whitespace-pre-wrap text-sm text-secondary-foreground">
              {session.current_objectives}
            </p>
          </div>
        ) : null}

        {session.notes ? (
          <div className="flex items-start gap-2 text-xs text-muted-foreground pt-0.5">
            <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p className="whitespace-pre-wrap">{session.notes}</p>
          </div>
        ) : null}
      </div>

      {attachments.length > 0 ? (
        <div className="mt-4 pt-4 border-t border-border/70">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {attachments.map((att) => (
              <button
                key={att.id}
                type="button"
                onClick={() => onOpenLightbox(att)}
                className="group relative aspect-video overflow-hidden rounded-lg border border-border bg-secondary/40 text-left focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
              >
                {att.signed_url ? (
                  <img
                    src={att.signed_url}
                    alt={att.caption || att.file_name}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                    Unavailable
                  </div>
                )}
                {att.caption ? (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-2 py-1.5">
                    <p className="truncate text-[11px] text-white/95">
                      {att.caption}
                    </p>
                  </div>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}
