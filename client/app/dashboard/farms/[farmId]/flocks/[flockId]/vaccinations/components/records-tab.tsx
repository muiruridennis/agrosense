"use client";

import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RecordCard } from "./record-card";
import type { VaccinationRecord } from "@/lib/hooks/vaccinations/use-vaccination-schedules";

interface RecordsTabProps {
  records: VaccinationRecord[] | undefined;
  isLoading: boolean;
  canManage: boolean;
  currentUserId: string | null;
  onVoid: (record: VaccinationRecord) => void;
}

export function RecordsTab({
  records,
  isLoading,
  canManage,
  currentUserId,
  onVoid,
}: RecordsTabProps) {
  if (isLoading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-14 w-full" />
        <Skeleton className="mt-2 h-14 w-full" />
      </Card>
    );
  }

  if (!records || records.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card/50 py-16 text-center">
        <p className="text-sm font-medium">No vaccination records</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Log a vaccination to start building this flock's history.
        </p>
      </div>
    );
  }

  const sorted = [...records].sort((a, b) =>
    b.vaccinationDate.localeCompare(a.vaccinationDate),
  );

  return (
    <Card className="overflow-hidden p-0">
      {sorted.map((r) => {
        const canEdit =
          canManage || (currentUserId !== null && r.recordedById === currentUserId);
        return (
          <RecordCard
            key={r.id}
            record={r}
            canEdit={canEdit}
            canVoid={canManage}
            onEdit={() => toast.info("Edit coming soon")}
            onVoid={() => onVoid(r)}
          />
        );
      })}
    </Card>
  );
}