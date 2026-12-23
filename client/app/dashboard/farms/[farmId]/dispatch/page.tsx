// app/dashboard/farms/[farmId]/dispatch/page.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, RefreshCw, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useScope } from "@/lib/hooks/useScope";
import { useDispatches } from "@/lib/hooks/useDispatch";
import { useDispatchAccess } from "@/lib/dispatch/access";
import { buildDispatchAttention } from "@/lib/dispatch/insights";
import type { StatusFilter } from "@/lib/dispatch/list";

import { DispatchAttentionPanel } from "./components/dispatch-attention-panel";
import { DispatchKpis } from "./components/dispatch-kpis";
import { DispatchTable } from "./components/dispatch-table";
import { CreateDispatchDialog } from "./components/create-dispatch-dialog";
import { EmptyState } from "./components/empty-state";

export default function DispatchPage() {
  const router = useRouter();
  const { farmId } = useScope();
  const access = useDispatchAccess();

  const [createOpen, setCreateOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const id = farmId ?? "";
  const dispatchesQuery = useDispatches(id, { limit: 200, offset: 0 });
  const dispatches = useMemo(
    () => dispatchesQuery.data?.items ?? [],
    [dispatchesQuery.data],
  );
  const attention = useMemo(
    () => buildDispatchAttention(dispatches),
    [dispatches],
  );

  if (!farmId) return <EmptyState />;

  if (!access.canView) {
    return (
      <Card className="flex flex-col items-center gap-3 p-12 text-center">
        <Truck className="size-10 text-foreground-subtle" />
        <div>
          <p className="font-medium">Dispatch isn’t available for your role</p>
          <p className="text-sm text-foreground-muted">
            Ask a farm member with access to help you with goods leaving the farm.
          </p>
        </div>
      </Card>
    );
  }

  const isLoading = dispatchesQuery.isLoading;
  const open = (dispatchId: string) =>
    router.push(`/dashboard/farms/${farmId}/dispatch/${dispatchId}`);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Dispatch</h1>
          <p className="text-sm text-foreground-muted">
            Follow goods from the store to the person receiving them.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="icon" aria-label="Refresh dispatches" onClick={() => dispatchesQuery.refetch()} disabled={dispatchesQuery.isFetching}>
            <RefreshCw className={dispatchesQuery.isFetching ? "size-4 animate-spin" : "size-4"} />
          </Button>
          {access.canOperate && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              New dispatch
            </Button>
          )}
        </div>
      </div>

      {dispatchesQuery.isError && (
        <Card role="alert" className="flex-row items-center justify-between gap-3 p-4">
          <p className="text-sm text-danger">Dispatches didn’t load. Check your connection and try again.</p>
          <Button variant="outline" size="sm" onClick={() => dispatchesQuery.refetch()}>Try again</Button>
        </Card>
      )}

      {isLoading ? (
        <Skeleton className="h-72 w-full rounded-2xl lg:h-36" />
      ) : dispatchesQuery.data ? (
        <DispatchKpis
          dispatches={dispatches}
          onSelect={(status) => {
            setStatusFilter(status);
            document.getElementById("dispatch-list")?.scrollIntoView();
          }}
        />
      ) : null}

      {!isLoading && attention.length > 0 && (
        <DispatchAttentionPanel rows={attention} farmId={farmId} onOpen={open} />
      )}

      <section id="dispatch-list" className="scroll-mt-20 space-y-3">
        <h2 className="text-lg font-semibold">Dispatch records</h2>
        {isLoading ? (
          <Card className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        ) : !dispatchesQuery.data ? null : (
          <DispatchTable
            dispatches={dispatches}
            farmId={farmId}
            access={access}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onOpen={(d) => open(d.id)}
            onCreate={() => setCreateOpen(true)}
          />
        )}
      </section>

      <CreateDispatchDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        farmId={farmId}
        onCreated={open}
      />
    </div>
  );
}