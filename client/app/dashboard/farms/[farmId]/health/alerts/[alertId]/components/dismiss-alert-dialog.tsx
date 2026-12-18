"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { XCircle } from "lucide-react";

interface DismissAlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
  isPending?: boolean;
}

export function DismissAlertDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: DismissAlertDialogProps) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  const trimmed = reason.trim();
  const canSubmit = trimmed.length >= 5;

  const handleConfirm = () => {
    if (!canSubmit) return;
    onConfirm(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-muted p-2">
              <XCircle className="h-5 w-5 text-muted-foreground" />
            </div>
            <DialogTitle>Dismiss this alert?</DialogTitle>
          </div>
          <DialogDescription className="pt-3">
            Dismissing tells the system this alert is noise. The reason is
            recorded and used to tune future alerts. Dismissed alerts cannot be
            un-dismissed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="dismiss-reason" className="text-xs">
            Why is this alert noise? (required, min 5 chars)
          </Label>
          <Textarea
            id="dismiss-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. False positive — flock was moved to new house that day."
            rows={4}
            className="resize-none"
            autoFocus
          />
          {!canSubmit && trimmed.length > 0 && (
            <p className="text-xs text-destructive">
              Reason must be at least 5 characters.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!canSubmit || isPending}
            variant="destructive"
          >
            {isPending ? "Dismissing…" : "Dismiss alert"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}