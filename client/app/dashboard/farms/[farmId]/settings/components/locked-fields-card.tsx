"use client";

import { Card } from "@/components/ui/card";
import { Lock } from "lucide-react";
import type { FarmSettings } from "@/lib/hooks/settings/use-farm-settings";

interface LockedFieldsCardProps {
  farm: FarmSettings;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function LockedFieldsCard({ farm }: LockedFieldsCardProps) {
  return (
    <Card className="p-6">
      <div className="mb-1 flex items-center gap-2">
        <Lock className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Locked information</h2>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        These values are set when the farm is created and cannot be changed
        directly.
      </p>

      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Country
          </dt>
          <dd className="mt-0.5">{farm.country}</dd>
        </div>

        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Timezone
          </dt>
          <dd className="mt-0.5">{farm.timezone}</dd>
        </div>

        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Created
          </dt>
          <dd className="mt-0.5">{formatDate(farm.createdAt)}</dd>
        </div>
      </dl>

      <p className="mt-4 border-t pt-3 text-[11px] text-muted-foreground">
        Country and timezone changes require a migration flow — contact
        support. Changing timezone would rewrite the meaning of "today" for
        every past record and every scheduled job.
      </p>
    </Card>
  );
}