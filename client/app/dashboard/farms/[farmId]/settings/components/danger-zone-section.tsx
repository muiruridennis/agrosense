"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, AlertTriangle } from "lucide-react";
import { DeleteFarmDialog } from "./delete-farm-dialog";

interface DangerZoneSectionProps {
  farmId: string;
  farmName: string;
  isOwner: boolean;
}

export function DangerZoneSection({
  farmId,
  farmName,
  isOwner,
}: DangerZoneSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!isOwner) return null;

  return (
    <>
      <Card className="border-destructive/30 p-5">
        <div className="mb-3 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <h2 className="text-sm font-semibold text-destructive">
            Danger zone
          </h2>
        </div>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Delete this farm</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Permanently delete {farmName}. All flocks, records, health data,
              and finances will be lost. This cannot be undone.
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDialogOpen(true)}
            className="shrink-0"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Delete farm
          </Button>
        </div>
      </Card>

      <DeleteFarmDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        farmId={farmId}
        farmName={farmName}
      />
    </>
  );
}