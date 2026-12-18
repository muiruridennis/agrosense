// app/dashboard/farms/[farmId]/components/RecordChooserDialog.tsx
"use client";

import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowRight, Clock } from "lucide-react";

interface Flock {
  id: string;
  name?: string;
  breed?: string;
  houseId?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  flocks: Flock[];
}

export function RecordChooserDialog({
  open,
  onOpenChange,
  farmId,
  flocks,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record today's activity</DialogTitle>
          <p className="text-[12.5px] text-muted-foreground">
            {flocks.length} flock{flocks.length === 1 ? "" : "s"} still need
            today's record. Pick one to log.
          </p>
        </DialogHeader>

        <ul className="-mx-2 divide-y divide-border">
          {flocks.map((flock) => (
            <li key={flock.id}>
              <Link
                href={`/dashboard/farms/${farmId}/poultry/flocks/${flock.id}/records/new`}
                onClick={() => onOpenChange(false)}
                className="group flex items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors hover:bg-background-subtle"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning-bg/60 text-warning">
                    <Clock className="h-3.5 w-3.5" strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-foreground">
                      {flock.name ?? flock.breed ?? "Flock"}
                    </p>
                    {flock.breed && flock.name && (
                      <p className="mt-0.5 truncate text-[11px] text-foreground-subtle">
                        {flock.breed}
                      </p>
                    )}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-foreground-subtle transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
