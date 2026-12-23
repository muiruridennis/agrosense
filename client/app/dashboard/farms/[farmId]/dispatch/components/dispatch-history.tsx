// …/dispatch/components/dispatch-history.tsx
"use client";

import { Button } from "@/components/ui/button";
import { useDispatchHistory } from "@/lib/hooks/useDispatch";
import { DispatchAuditAction } from "@/types/dispatch";

const LABEL: Record<DispatchAuditAction, string> = {
  CREATED: "Draft created",
  UPDATED: "Draft edited",
  MARKED_READY: "Marked ready",
  AUTHORIZED: "Authorized",
  DISPATCHED: "Goods released",
  CANCELLED: "Cancelled",
  VOIDED: "Voided",
  RECEIPT_CONFIRMED: "Receipt confirmed",
  RECEIPT_DISPUTED: "Delivery disputed",
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function DispatchHistory({ farmId, dispatchId }: { farmId: string; dispatchId: string }) {
  const { data = [], isLoading, isError, refetch } = useDispatchHistory(farmId, dispatchId);

  return (
    <section className="card p-4">
      <h2 className="text-base">History</h2>
      {isLoading && <p className="mt-2 text-sm text-foreground-muted">Loading history…</p>}
      {isError && (
        <Button variant="outline" size="sm" className="mt-2" onClick={() => refetch()}>
          History didn’t load. Try again
        </Button>
      )}
      <ol className="mt-3 ml-1 border-l border-border">
        {[...data].reverse().map((e) => (
          <li key={e.id} className="relative pb-4 pl-5 last:pb-0">
            <span aria-hidden className="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-primary" />
            <p className="text-sm font-medium">{LABEL[e.action]}</p>
            <p className="text-caption text-foreground-subtle">{when(e.createdAt)}</p>
            {e.reason && <p className="text-sm text-foreground-muted">{e.reason}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}