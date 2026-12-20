import * as React from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  COMMON_GENRES,
  COMMON_PLATFORMS,
  GAME_STATUS_LABELS,
  type Game,
  type GameStatus,
} from "@/types/database";
import { createGame, updateGame, uploadGameCover } from "@/services/games";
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

interface GameFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  game?: Game | null;
  onSaved: (game: Game) => void;
}

export function GameFormDialog({
  open,
  onOpenChange,
  game,
  onSaved,
}: GameFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open ? (
          <GameFormBody
            key={game?.id ?? "new-game"}
            game={game}
            onOpenChange={onOpenChange}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function GameFormBody({
  game,
  onOpenChange,
  onSaved,
}: {
  game?: Game | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (game: Game) => void;
}) {
  const isEditing = Boolean(game);
  const isKnownPlatform = game
    ? (COMMON_PLATFORMS as readonly string[]).includes(game.platform)
    : true;

  const [title, setTitle] = React.useState(game?.title ?? "");
  const [platform, setPlatform] = React.useState(
    game ? (isKnownPlatform ? game.platform : "Other") : "PC"
  );
  const [customPlatform, setCustomPlatform] = React.useState(
    game && !isKnownPlatform ? game.platform : ""
  );
  const [genre, setGenre] = React.useState(game?.genre ?? "");
  const [status, setStatus] = React.useState<GameStatus>(
    game?.status ?? "playing"
  );
  const [developer, setDeveloper] = React.useState(game?.developer ?? "");
  const [releaseYear, setReleaseYear] = React.useState(
    game?.release_year ? String(game.release_year) : ""
  );
  const [notes, setNotes] = React.useState(game?.notes ?? "");
  const [coverFile, setCoverFile] = React.useState<File | null>(null);
  const [coverPreview, setCoverPreview] = React.useState<string | null>(
    game?.cover_url ?? null
  );
  const [isSaving, setIsSaving] = React.useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Cover image must be 5 MB or smaller.");
      return;
    }
    setCoverFile(file);
    const reader = new FileReader();
    reader.onload = () => setCoverPreview(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const resolvedPlatform =
      platform === "Other" ? customPlatform.trim() : platform;

    if (!title.trim()) {
      toast.error("Game title is required.");
      return;
    }
    if (!resolvedPlatform) {
      toast.error("Platform is required.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        title: title.trim(),
        platform: resolvedPlatform,
        genre: genre.trim(),
        status,
        developer: developer.trim() || null,
        release_year: releaseYear.trim() ? Number(releaseYear.trim()) : null,
        notes: notes.trim(),
      };

      let savedGame =
        isEditing && game
          ? await updateGame(game.id, payload)
          : await createGame(payload);

      if (coverFile) {
        try {
          const uploaded = await uploadGameCover(
            savedGame.id,
            coverFile,
            savedGame.cover_storage_path
          );
          savedGame = {
            ...savedGame,
            cover_storage_path: uploaded.cover_storage_path,
            cover_url: uploaded.cover_url,
          };
        } catch (err) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Game saved, but cover image upload failed."
          );
        }
      }

      toast.success(isEditing ? "Game updated." : "Game added to library.");
      onSaved(savedGame);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save game."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEditing ? "Edit game" : "Add game to library"}
        </DialogTitle>
        <DialogDescription>
          Track any title manually across PC, consoles, handhelds, or retro platforms.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
          <div className="space-y-2">
            <Label>Cover image</Label>
            <label className="group relative flex aspect-[3/4] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-secondary/40 text-center transition-colors hover:border-primary/50 hover:bg-secondary/70">
              {coverPreview ? (
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="p-2 text-muted-foreground">
                  <ImagePlus className="mx-auto h-5 w-5 mb-1.5" />
                  <span className="text-[11px] leading-tight block">
                    Upload cover
                  </span>
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFileChange}
                className="sr-only"
              />
              {coverFile ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setCoverFile(null);
                    setCoverPreview(game?.cover_url ?? null);
                  }}
                  className="absolute right-1.5 top-1.5 rounded-full bg-black/75 p-1 text-white hover:bg-black"
                  aria-label="Clear selected cover"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </label>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="game-title">Title *</Label>
              <Input
                id="game-title"
                placeholder="e.g. Baldur's Gate 3, Elden Ring, Disco Elysium"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={200}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="game-platform">Platform *</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger id="game-platform">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMMON_PLATFORMS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="game-status">Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as GameStatus)}
                >
                  <SelectTrigger id="game-status">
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
            </div>

            {platform === "Other" ? (
              <div className="space-y-1.5">
                <Label htmlFor="game-custom-platform">Custom platform *</Label>
                <Input
                  id="game-custom-platform"
                  placeholder="e.g. PlayStation 2, Game Boy Advance"
                  value={customPlatform}
                  onChange={(e) => setCustomPlatform(e.target.value)}
                  required
                  maxLength={100}
                />
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="game-genre">Genre</Label>
                <Input
                  id="game-genre"
                  list="savestate-genres"
                  placeholder="e.g. Action RPG"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  maxLength={100}
                />
                <datalist id="savestate-genres">
                  {COMMON_GENRES.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="game-year">Release year</Label>
                <Input
                  id="game-year"
                  type="number"
                  min={1970}
                  max={2100}
                  placeholder="e.g. 2023"
                  value={releaseYear}
                  onChange={(e) => setReleaseYear(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="game-developer">Developer (optional)</Label>
          <Input
            id="game-developer"
            placeholder="e.g. Larian Studios, FromSoftware"
            value={developer}
            onChange={(e) => setDeveloper(e.target.value)}
            maxLength={150}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="game-notes">Library notes (optional)</Label>
          <Textarea
            id="game-notes"
            placeholder="DLC owned, mod list, control reminders, or general thoughts..."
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
          <Button type="submit" disabled={isSaving} id="game-form-submit">
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Add game"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
