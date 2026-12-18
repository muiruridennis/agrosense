// app/dashboard/farms/[farmId]/flocks/components/ChangeStageDialog.tsx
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
import { cn } from "@/lib/utils";
import { useUpdateFlockStage } from "@/lib/hooks/usePoultry";

import {
  STAGE_LABEL,
  getStagesForFlockType,
  type FlockStage,
} from "../../capabilities";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  flock: any;
}

export function ChangeStageDialog({
  open,
  onOpenChange,
  farmId,
  flock,
}: Props) {
  const [selected, setSelected] = useState<FlockStage>(
    flock.stage as FlockStage,
  );

  const stages = getStagesForFlockType(flock.type);
  const mutation = useUpdateFlockStage(farmId, flock.id);

  const handleSave = async () => {
    await mutation.mutateAsync(selected);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change stage</DialogTitle>
          <DialogDescription>
            Current stage:{" "}
            <span className="font-semibold text-foreground">
              {STAGE_LABEL[flock.stage as FlockStage] ?? flock.stage}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          {stages.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSelected(s)}
              className={cn(
                "rounded-lg border px-3 py-2 text-[12.5px] font-medium transition-colors",
                selected === s
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-foreground-muted hover:border-input",
              )}
            >
              {STAGE_LABEL[s]}
            </button>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={
              selected === flock.stage || mutation.isPending
            }
          >
            {mutation.isPending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}