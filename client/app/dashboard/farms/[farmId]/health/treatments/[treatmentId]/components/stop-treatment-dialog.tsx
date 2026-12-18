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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Ban } from "lucide-react";

interface StopTreatmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
  isPending?: boolean;
}

export function StopTreatmentDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: StopTreatmentDialogProps) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  const canSubmit = reason.trim().length >= 5;

  const handleConfirm = () => {
    if (!canSubmit) return;
    onConfirm(reason.trim());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-slate-100 p-2">
              <Ban className="h-5 w-5 text-slate-600" />
            </div>
            <DialogTitle>Stop treatment</DialogTitle>
          </div>
          <DialogDescription className="pt-3">
            Stopping a treatment before it completes. Withdrawal periods are
            still enforced — you cannot undo the drug that was already given.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="stop-reason" className="text-xs">
            Why are you stopping this treatment? (required)
          </Label>
          <Textarea
            id="stop-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Vet advised switching products due to adverse reaction."
            rows={3}
            className="resize-none"
            autoFocus
          />
          {!canSubmit && reason.length > 0 && (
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
            {isPending ? "Stopping…" : "Stop treatment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}