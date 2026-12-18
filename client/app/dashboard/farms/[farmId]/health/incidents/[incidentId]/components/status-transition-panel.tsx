"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowRight } from "lucide-react";
import type { IncidentStatus } from "@/types/health";

const TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  suspected: ["investigating", "ruled_out"],
  investigating: ["treating", "ruled_out"],
  confirmed: ["treating", "recovering"],
  treating: ["recovering"],
  recovering: ["treating"],
  ruled_out: ["investigating"],
  closed: [],
};

const STATUS_LABELS: Record<IncidentStatus, string> = {
  suspected: "Suspected",
  investigating: "Investigating",
  confirmed: "Confirmed",
  ruled_out: "Ruled out",
  treating: "Treating",
  recovering: "Recovering",
  closed: "Closed",
};

interface StatusTransitionPanelProps {
  currentStatus: IncidentStatus;
  onTransition: (to: IncidentStatus, note?: string) => void;
  isPending: boolean;
}

export function StatusTransitionPanel({
  currentStatus,
  onTransition,
  isPending,
}: StatusTransitionPanelProps) {
  const [selected, setSelected] = useState<IncidentStatus | null>(null);
  const [note, setNote] = useState("");

  const availableTransitions = TRANSITIONS[currentStatus] ?? [];

  const handleConfirm = () => {
    if (!selected) return;
    onTransition(selected, note.trim() || undefined);
    setSelected(null);
    setNote("");
  };

  if (currentStatus === "closed") {
    return (
      <Card className="p-5">
        <p className="text-sm font-semibold">Status</p>
        <p className="mt-2 text-xs text-muted-foreground">
          This incident is closed. Reopen it from the actions above to continue
          tracking.
        </p>
      </Card>
    );
  }

  if (availableTransitions.length === 0) return null;

  return (
    <>
      <Card className="p-5">
        <p className="mb-3 text-sm font-semibold">Move to</p>
        <div className="flex flex-wrap gap-2">
          {availableTransitions.map((to) => (
            <Button
              key={to}
              variant="outline"
              size="sm"
              onClick={() => setSelected(to)}
              disabled={isPending}
            >
              {STATUS_LABELS[to]}
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Confirming a diagnosis and closing the incident have their own
          dedicated actions above.
        </p>
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Move to {selected ? STATUS_LABELS[selected] : ""}?
            </DialogTitle>
            <DialogDescription>
              This will be recorded in the incident timeline with your name and
              the current timestamp.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="transition-note" className="text-xs">
              Note (optional)
            </Label>
            <Textarea
              id="transition-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What changed? What are you doing next?"
              rows={3}
              className="resize-none"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelected(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirm} disabled={isPending}>
              {isPending ? "Updating…" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}