"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { EmptyState } from "./empty-state";
import { CheckCircle2, AlertCircle, ChevronRight } from "lucide-react";

interface MissingFlock {
  flockId: string;
  displayName: string;
  house: { id: string; name: string };
}

interface MissingRecordsCardProps {
  activeFlocks: number;
  loggedCount: number;
  missing: MissingFlock[];
  farmId: string;
}

export function MissingRecordsCard({
  activeFlocks,
  loggedCount,
  missing,
  farmId,
}: MissingRecordsCardProps) {
  const router = useRouter();

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Missing today</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {loggedCount}/{activeFlocks} logged
        </span>
      </div>

      {missing.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All flocks logged"
          description="Every active flock has a record for today."
        />
      ) : (
        <div className="-mx-1">
          {missing.map((f) => (
            <button
              key={f.flockId}
              type="button"
              onClick={() =>
                router.push(
                  `/dashboard/farms/${farmId}/flock-records?flockId=${f.flockId}`,
                )
              }
              className="group flex w-full items-center justify-between gap-3 border-b px-1 py-2.5 text-left transition-colors last:border-b-0 hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{f.displayName}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {f.house.name}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}