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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2 } from "lucide-react";

interface CompleteTreatmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEndDate?: string;
  onConfirm: (data: { endDate?: string; outcome?: string }) => void;
  isPending?: boolean;
}

export function CompleteTreatmentDialog({
  open,
  onOpenChange,
  defaultEndDate,
  onConfirm,
  isPending,
}: CompleteTreatmentDialogProps) {
  const [endDate, setEndDate] = useState("");
  const [outcome, setOutcome] = useState("");

  useEffect(() => {
    if (open) {
      setEndDate(defaultEndDate ?? "");
      setOutcome("");
    }
  }, [open, defaultEndDate]);

  const handleConfirm = () => {
    onConfirm({
      endDate: endDate || undefined,
      outcome: outcome.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-emerald-100 p-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            </div>
            <DialogTitle>Complete treatment</DialogTitle>
          </div>
          <DialogDescription className="pt-3">
            Marks this treatment as completed. Withdrawal periods are not
            affected — they continue to be enforced until their end dates.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="complete-end-date" className="text-xs">
              End date
            </Label>
            <Input
              id="complete-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            <p className="text-[10px] text-muted-foreground">
              Defaults to today if left blank.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="complete-outcome" className="text-xs">
              Outcome (optional)
            </Label>
            <Textarea
              id="complete-outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="e.g. Full recovery, no further symptoms observed."
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isPending}>
            {isPending ? "Completing…" : "Complete treatment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}