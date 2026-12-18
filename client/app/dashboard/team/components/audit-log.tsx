"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useMemberAudit } from "@/lib/hooks/useFarmMembers";
import { FarmMember } from "@/types/farm-members";
import { AuditEntry } from "./audit-entry";

interface Props {
  farmId: string;
  members: FarmMember[];
  loading: boolean;
}

export function AuditLog({ farmId, members, loading }: Props) {
  const [limit, setLimit] = useState(50);
  const audit = useMemberAudit(farmId, limit);

  const entries = audit.data?.items ?? [];
  const total = audit.data?.total ?? 0;
  const hasMore = entries.length < total;

  if (loading || audit.isLoading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="mt-2 h-16 w-full" />
      </Card>
    );
  }

  if (entries.length === 0) {
    return (
      <Card className="py-16 text-center">
        <p className="text-sm font-medium text-foreground">No activity yet</p>
        <p className="mt-1 text-xs text-foreground-muted">
          Changes to your team will appear here.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-foreground-muted">
        <span className="font-medium text-foreground">{total}</span>{" "}
        {total === 1 ? "event" : "events"} recorded
      </p>

      <div className="space-y-2">
        {entries.map((entry) => (
          <AuditEntry key={entry.id} entry={entry} members={members} />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLimit((l) => l + 50)}
            disabled={audit.isFetching}
          >
            {audit.isFetching ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}

// Add import at top:
import { useState } from "react";