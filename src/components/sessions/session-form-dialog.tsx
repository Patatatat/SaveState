import * as React from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { GamingSession, Playthrough } from "@/types/database";
import { createSession, updateSession } from "@/services/sessions";
import { uploadSessionScreenshot } from "@/services/attachments";
import { todayIsoDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface QueuedScreenshot {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
}

interface SessionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playthroughs?: Array<Pick<Playthrough, "id" | "name" | "game_id" | "game">>;
  fixedPlaythroughId?: string;
  session?: GamingSession | null;
  onSaved: (session: GamingSession) => void;
}

export function SessionFormDialog({
  open,
  onOpenChange,
  playthroughs = [],
  fixedPlaythroughId,
  session,
  onSaved,
}: SessionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {open ? (
          <SessionFormBody
            key={session?.id ?? `new-${fixedPlaythroughId ?? "any"}`}
            playthroughs={playthroughs}
            fixedPlaythroughId={fixedPlaythroughId}
            session={session}
            onOpenChange={onOpenChange}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function SessionFormBody({
  playthroughs,
  fixedPlaythroughId,
  session,
  onOpenChange,
  onSaved,
}: {
  playthroughs: Array<Pick<Playthrough, "id" | "name" | "game_id" | "game">>;
  fixedPlaythroughId?: string;
  session?: GamingSession | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (session: GamingSession) => void;
}) {
  const isEditing = Boolean(session);
  const [playthroughId, setPlaythroughId] = React.useState(
    session?.playthrough_id ?? fixedPlaythroughId ?? playthroughs[0]?.id ?? ""
  );
  const [sessionDate, setSessionDate] = React.useState(
    session?.session_date ?? todayIsoDate()
  );
  const [durationMinutes, setDurationMinutes] = React.useState(
    session?.duration_minutes ? String(session.duration_minutes) : ""
  );
  const [chapterOrQuest, setChapterOrQuest] = React.useState(
    session?.chapter_or_quest ?? ""
  );
  const [location, setLocation] = React.useState(session?.location ?? "");
  const [summary, setSummary] = React.useState(session?.summary ?? "");
  const [importantEvents, setImportantEvents] = React.useState(
    session?.important_events ?? ""
  );
  const [currentObjectives, setCurrentObjectives] = React.useState(
    session?.current_objectives ?? ""
  );
  const [notes, setNotes] = React.useState(session?.notes ?? "");
  const [syncProgress, setSyncProgress] = React.useState(true);
  const [queuedScreenshots, setQueuedScreenshots] = React.useState<
    QueuedScreenshot[]
  >([]);
  const [isSaving, setIsSaving] = React.useState(false);

  function handleAddFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const accepted: QueuedScreenshot[] = [];

    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds the 10 MB screenshot limit.`);
        continue;
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        caption: "",
      });
    }

    if (accepted.length > 0) {
      setQueuedScreenshots((prev) => [...prev, ...accepted]);
    }
    e.target.value = "";
  }

  function removeQueued(id: string) {
    setQueuedScreenshots((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const resolvedPlaythroughId = fixedPlaythroughId || playthroughId;

    if (!isEditing && !resolvedPlaythroughId) {
      toast.error("Please select a playthrough.");
      return;
    }

    if (
      !summary.trim() &&
      !importantEvents.trim() &&
      !currentObjectives.trim() &&
      !notes.trim() &&
      !chapterOrQuest.trim() &&
      !location.trim()
    ) {
      toast.error(
        "Fill in at least one field (what happened, chapter, location, events, objectives, or notes)."
      );
      return;
    }

    setIsSaving(true);
    try {
      const payload = isEditing
        ? {
            session_date: sessionDate,
            duration_minutes: durationMinutes.trim()
              ? Number(durationMinutes.trim())
              : null,
            location: location.trim(),
            chapter_or_quest: chapterOrQuest.trim(),
            summary: summary.trim(),
            important_events: importantEvents.trim(),
            current_objectives: currentObjectives.trim(),
            notes: notes.trim(),
          }
        : {
            playthrough_id: resolvedPlaythroughId,
            session_date: sessionDate,
            duration_minutes: durationMinutes.trim()
              ? Number(durationMinutes.trim())
              : null,
            location: location.trim(),
            chapter_or_quest: chapterOrQuest.trim(),
            summary: summary.trim(),
            important_events: importantEvents.trim(),
            current_objectives: currentObjectives.trim(),
            notes: notes.trim(),
            sync_playthrough_progress: syncProgress,
          };

      const savedSession =
        isEditing && session
          ? await updateSession(session.id, payload)
          : await createSession(payload);

      const uploadedAttachments = [...(savedSession.attachments ?? [])];

      for (const item of queuedScreenshots) {
        try {
          const uploaded = await uploadSessionScreenshot(
            savedSession.id,
            item.file,
            item.caption
          );
          uploadedAttachments.push(uploaded);
        } catch (err) {
          toast.error(
            `Failed to upload "${item.file.name}": ${
              err instanceof Error ? err.message : "Unknown error"
            }`
          );
        }
        URL.revokeObjectURL(item.previewUrl);
      }

      toast.success(isEditing ? "Session updated." : "Gaming session recorded.");
      onSaved({ ...savedSession, attachments: uploadedAttachments });
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save session."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Edit gaming session" : "Record gaming session"}
        </DialogTitle>
        <DialogDescription>
          Log as much or as little as you remember. Every field except the date is optional — just add at least one detail.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isEditing && !fixedPlaythroughId ? (
          <div className="space-y-1.5">
            <Label htmlFor="session-playthrough">Playthrough *</Label>
            <Select value={playthroughId} onValueChange={setPlaythroughId}>
              <SelectTrigger id="session-playthrough">
                <SelectValue placeholder="Choose a playthrough" />
              </SelectTrigger>
              <SelectContent>
                {playthroughs.map((pt) => (
                  <SelectItem key={pt.id} value={pt.id}>
                    {pt.game ? `${pt.game.title} — ` : ""}
                    {pt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="session-date">Session date *</Label>
            <Input
              id="session-date"
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="session-duration">Duration (minutes)</Label>
            <Input
              id="session-duration"
              type="number"
              min={1}
              max={1440}
              placeholder="e.g. 90"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="session-chapter">Chapter or quest</Label>
            <Input
              id="session-chapter"
              placeholder="e.g. Chapter 4 — The Sunken Archive"
              value={chapterOrQuest}
              onChange={(e) => setChapterOrQuest(e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="session-location">Location</Label>
            <Input
              id="session-location"
              placeholder="e.g. Lower Undead Burg, Moonrise Towers"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={200}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="session-summary">What happened during the session</Label>
          <Textarea
            id="session-summary"
            placeholder="Quick recap of bosses beaten, areas explored, conversations, or progress made..."
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            maxLength={8000}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="session-events">Important events &amp; decisions</Label>
            <Textarea
              id="session-events"
              placeholder="Key choices, NPCs met, factions sided with, items found..."
              value={importantEvents}
              onChange={(e) => setImportantEvents(e.target.value)}
              rows={3}
              maxLength={8000}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="session-objectives">Current objectives</Label>
            <Textarea
              id="session-objectives"
              placeholder="What you still need to do next time you boot the game..."
              value={currentObjectives}
              onChange={(e) => setCurrentObjectives(e.target.value)}
              rows={3}
              maxLength={4000}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="session-notes">Free-form notes</Label>
          <Textarea
            id="session-notes"
            placeholder="Puzzle codes, build ideas, boss weaknesses, or reminders..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            maxLength={8000}
          />
        </div>

        <div className="space-y-2.5 rounded-lg border border-border bg-secondary/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs">Screenshot attachments (private)</Label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent transition-colors">
              <ImagePlus className="h-3.5 w-3.5 text-primary" />
              Add images
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                multiple
                onChange={handleAddFiles}
                className="sr-only"
              />
            </label>
          </div>

          {queuedScreenshots.length > 0 ? (
            <div className="space-y-2">
              {queuedScreenshots.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-lg border border-border bg-background/70 p-2"
                >
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-12 w-16 rounded object-cover shrink-0 border border-border"
                  />
                  <Input
                    placeholder="Optional caption (e.g. Map marker before boss door)"
                    value={item.caption}
                    onChange={(e) =>
                      setQueuedScreenshots((prev) =>
                        prev.map((q) =>
                          q.id === item.id
                            ? { ...q, caption: e.target.value }
                            : q
                        )
                      )
                    }
                    className="h-8 text-xs"
                    maxLength={500}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 hover:text-red-400"
                    onClick={() => removeQueued(item.id)}
                    aria-label="Remove queued screenshot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Attach map screenshots, quest logs, inventory builds, or memorable moments (up to 10 MB each).
            </p>
          )}
        </div>

        {!isEditing ? (
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={syncProgress}
              onChange={(e) => setSyncProgress(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border accent-primary"
            />
            Update playthrough&apos;s current chapter, location, and objective from this session
          </label>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving} id="session-form-submit">
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Record session"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
