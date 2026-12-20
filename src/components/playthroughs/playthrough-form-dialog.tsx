import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  PLAYTHROUGH_STATUS_LABELS,
  type Game,
  type Playthrough,
  type PlaythroughStatus,
} from "@/types/database";
import { createPlaythrough, updatePlaythrough } from "@/services/playthroughs";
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

interface PlaythroughFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  games?: Array<Pick<Game, "id" | "title" | "platform">>;
  fixedGameId?: string;
  playthrough?: Playthrough | null;
  onSaved: (playthrough: Playthrough) => void;
}

export function PlaythroughFormDialog({
  open,
  onOpenChange,
  games = [],
  fixedGameId,
  playthrough,
  onSaved,
}: PlaythroughFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open ? (
          <PlaythroughFormBody
            key={playthrough?.id ?? `new-${fixedGameId ?? "any"}`}
            games={games}
            fixedGameId={fixedGameId}
            playthrough={playthrough}
            onOpenChange={onOpenChange}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PlaythroughFormBody({
  games,
  fixedGameId,
  playthrough,
  onOpenChange,
  onSaved,
}: {
  games: Array<Pick<Game, "id" | "title" | "platform">>;
  fixedGameId?: string;
  playthrough?: Playthrough | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (playthrough: Playthrough) => void;
}) {
  const isEditing = Boolean(playthrough);
  const [gameId, setGameId] = React.useState(
    playthrough?.game_id ?? fixedGameId ?? games[0]?.id ?? ""
  );
  const [name, setName] = React.useState(playthrough?.name ?? "");
  const [difficulty, setDifficulty] = React.useState(
    playthrough?.difficulty ?? ""
  );
  const [status, setStatus] = React.useState<PlaythroughStatus>(
    playthrough?.status ?? "active"
  );
  const [startedAt, setStartedAt] = React.useState(
    playthrough ? playthrough.started_at ?? "" : todayIsoDate()
  );
  const [completedAt, setCompletedAt] = React.useState(
    playthrough?.completed_at ?? ""
  );
  const [currentChapter, setCurrentChapter] = React.useState(
    playthrough?.current_chapter ?? ""
  );
  const [currentLocation, setCurrentLocation] = React.useState(
    playthrough?.current_location ?? ""
  );
  const [currentObjective, setCurrentObjective] = React.useState(
    playthrough?.current_objective ?? ""
  );
  const [notes, setNotes] = React.useState(playthrough?.notes ?? "");
  const [isSaving, setIsSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const resolvedGameId = fixedGameId || gameId;
    if (!isEditing && !resolvedGameId) {
      toast.error("Please select a game.");
      return;
    }
    if (!name.trim()) {
      toast.error("Playthrough name is required.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = isEditing
        ? {
            name: name.trim(),
            difficulty: difficulty.trim(),
            status,
            started_at: startedAt || null,
            completed_at: completedAt || null,
            current_chapter: currentChapter.trim(),
            current_location: currentLocation.trim(),
            current_objective: currentObjective.trim(),
            notes: notes.trim(),
          }
        : {
            game_id: resolvedGameId,
            name: name.trim(),
            difficulty: difficulty.trim(),
            status,
            started_at: startedAt || null,
            completed_at: completedAt || null,
            current_chapter: currentChapter.trim(),
            current_location: currentLocation.trim(),
            current_objective: currentObjective.trim(),
            notes: notes.trim(),
          };

      const saved =
        isEditing && playthrough
          ? await updatePlaythrough(playthrough.id, payload)
          : await createPlaythrough(payload);

      toast.success(
        isEditing ? "Playthrough updated." : "Playthrough created."
      );
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save playthrough."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Edit playthrough" : "New playthrough"}
        </DialogTitle>
        <DialogDescription>
          Each playthrough keeps its own isolated timeline, progress markers, and AI memory.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isEditing && !fixedGameId ? (
          <div className="space-y-1.5">
            <Label htmlFor="pt-game">Game *</Label>
            <Select value={gameId} onValueChange={setGameId}>
              <SelectTrigger id="pt-game">
                <SelectValue placeholder="Choose a game from your library" />
              </SelectTrigger>
              <SelectContent>
                {games.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.title} ({g.platform})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pt-name">Playthrough name *</Label>
            <Input
              id="pt-name"
              placeholder="e.g. Blind First Run, Honor Mode, NG+ Mage"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={150}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-difficulty">Difficulty</Label>
            <Input
              id="pt-difficulty"
              placeholder="e.g. Normal, Tactician, Hardcore"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              maxLength={80}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pt-status">Status</Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as PlaythroughStatus)}
            >
              <SelectTrigger id="pt-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(
                  Object.keys(PLAYTHROUGH_STATUS_LABELS) as PlaythroughStatus[]
                ).map((s) => (
                  <SelectItem key={s} value={s}>
                    {PLAYTHROUGH_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-started">Start date</Label>
            <Input
              id="pt-started"
              type="date"
              value={startedAt}
              onChange={(e) => setStartedAt(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-completed">Completion date</Label>
            <Input
              id="pt-completed"
              type="date"
              value={completedAt}
              onChange={(e) => setCompletedAt(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pt-chapter">Current chapter / act</Label>
            <Input
              id="pt-chapter"
              placeholder="e.g. Act 2 — Shadow-Cursed Lands"
              value={currentChapter}
              onChange={(e) => setCurrentChapter(e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pt-location">Current location</Label>
            <Input
              id="pt-location"
              placeholder="e.g. Last Light Inn"
              value={currentLocation}
              onChange={(e) => setCurrentLocation(e.target.value)}
              maxLength={200}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pt-objective">Current objective</Label>
          <Input
            id="pt-objective"
            placeholder="e.g. Investigate Moonrise Towers before entering the gauntlet"
            value={currentObjective}
            onChange={(e) => setCurrentObjective(e.target.value)}
            maxLength={1000}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pt-notes">Run notes / build rules (optional)</Label>
          <Textarea
            id="pt-notes"
            placeholder="Character build, self-imposed rules, romance/faction goals..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            maxLength={5000}
          />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving} id="playthrough-form-submit">
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Create playthrough"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
