import * as React from "react";
import { Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Attachment } from "@/types/database";
import {
  deleteAttachment,
  updateAttachmentCaption,
} from "@/services/attachments";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ScreenshotLightboxProps {
  attachment: Attachment | null;
  onClose: () => void;
  onUpdated: (attachment: Attachment) => void;
  onDeleted: (attachmentId: string, sessionId: string) => void;
}

export function ScreenshotLightbox({
  attachment,
  onClose,
  onUpdated,
  onDeleted,
}: ScreenshotLightboxProps) {
  return (
    <Dialog
      open={Boolean(attachment)}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-w-4xl p-5">
        {attachment ? (
          <LightboxBody
            key={attachment.id}
            attachment={attachment}
            onClose={onClose}
            onUpdated={onUpdated}
            onDeleted={onDeleted}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function LightboxBody({
  attachment,
  onClose,
  onUpdated,
  onDeleted,
}: {
  attachment: Attachment;
  onClose: () => void;
  onUpdated: (attachment: Attachment) => void;
  onDeleted: (attachmentId: string, sessionId: string) => void;
}) {
  const [caption, setCaption] = React.useState(attachment.caption ?? "");
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  async function handleSaveCaption(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateAttachmentCaption(attachment.id, caption);
      onUpdated({ ...attachment, caption: updated.caption });
      toast.success("Caption updated.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update caption."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      "Delete this screenshot permanently from private storage?"
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      await deleteAttachment(attachment);
      toast.success("Screenshot deleted.");
      onDeleted(attachment.id, attachment.session_id);
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete screenshot."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="truncate text-base">
          {attachment.caption || attachment.file_name}
        </DialogTitle>
      </DialogHeader>

      <div className="overflow-hidden rounded-xl border border-border bg-black/80 flex items-center justify-center max-h-[65vh]">
        {attachment.signed_url ? (
          <img
            src={attachment.signed_url}
            alt={attachment.caption || attachment.file_name}
            className="max-h-[65vh] w-auto object-contain"
          />
        ) : (
          <div className="py-20 text-sm text-muted-foreground">
            Unable to load signed screenshot URL.
          </div>
        )}
      </div>

      <form onSubmit={handleSaveCaption} className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="lightbox-caption">Caption</Label>
            <Input
              id="lightbox-caption"
              placeholder="Describe what this screenshot shows..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save caption
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Delete
            </Button>
          </div>
        </div>
        <p className="font-mono text-[11px] text-muted-foreground">
          {attachment.file_name} · {(attachment.file_size_bytes / 1024).toFixed(0)} KB · Uploaded {formatDate(attachment.created_at)}
        </p>
      </form>
    </>
  );
}
