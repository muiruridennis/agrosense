// app/dashboard/farms/[farmId]/flocks/components/CloseFlockDialog.tsx
"use client";

import { useState } from "react";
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
import { useCloseFlock } from "@/lib/hooks/usePoultry";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  flock: any;
}

export function CloseFlockDialog({
  open,
  onOpenChange,
  farmId,
  flock,
}: Props) {
  const [reason, setReason] = useState("");
  const mutation = useCloseFlock(farmId, flock.id);

  const handleClose = async () => {
    await mutation.mutateAsync({ reason: reason.trim() || undefined });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Close flock</DialogTitle>
          <DialogDescription>
            Closing marks this flock as finished. It cannot record new events
            afterward. Existing records are preserved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <label className="text-[12.5px] font-medium text-foreground">
            Reason (optional)
          </label>
          <Textarea
            placeholder="e.g. Harvested, sold, or culled"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleClose}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Closing…" : "Close flock"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}