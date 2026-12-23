// app/dashboard/farms/[farmId]/dispatch/[dispatchId]/page.tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { useDispatchAccess } from "@/lib/dispatch/access";
import {
  useAuthorizeDispatch,
  useCancelDispatch,
  useConfirmReceipt,
  useDispatch,
  useDisputeReceipt,
  useMarkReady,
  useReleaseDispatch,
  useVoidDispatch,
} from "@/lib/hooks/useDispatch";
import { useScope } from "@/lib/hooks/useScope";

import { DispatchDetail, type DetailAction } from "../components/dispatch-detail";
import { CreateDispatchDialog } from "../components/create-dispatch-dialog";
import { DispatchHistory } from "../components/dispatch-history";

export default function DispatchDetailPage() {
  const { dispatchId } = useParams<{ dispatchId: string }>();
  const { farmId } = useScope();
  const id = farmId ?? "";
  const access = useDispatchAccess();

  const [editing, setEditing] = useState(false);
  const query = useDispatch(id, dispatchId);
  const ready = useMarkReady(id, dispatchId);
  const authorize = useAuthorizeDispatch(id, dispatchId);
  const release = useReleaseDispatch(id, dispatchId);
  const cancel = useCancelDispatch(id, dispatchId);
  const voided = useVoidDispatch(id, dispatchId);
  const receipt = useConfirmReceipt(id, dispatchId);
  const dispute = useDisputeReceipt(id, dispatchId);

  const onAction = async (action: DetailAction) => {
    try {
      switch (action.type) {
        case "ready":
          return await ready.mutateAsync();
        case "authorize":
          return await authorize.mutateAsync();
        case "release":
          return await release.mutateAsync();
        case "cancel":
          return await cancel.mutateAsync({ reason: action.reason });
        case "void":
          return await voided.mutateAsync({ reason: action.reason });
        case "receipt":
          return await receipt.mutateAsync({ receivedByName: action.receivedByName });
        case "dispute":
          return await dispute.mutateAsync({ notes: action.notes });
      }
    } catch (error) {
      // A refusal often means someone else changed it, so reload what's true now.
      void query.refetch();
      throw error;
    }
  };

  const back = `/dashboard/farms/${id}/dispatch`;
  const notFound = query.error instanceof ApiError && query.error.statusCode === 404;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href={back}>
            <ArrowLeft className="size-4" /> All dispatches
          </Link>
        </Button>
        <Button variant="ghost" size="icon" aria-label="Refresh dispatch" disabled={query.isFetching} onClick={() => query.refetch()}>
          <RefreshCw className={query.isFetching ? "size-4 animate-spin" : "size-4"} />
        </Button>
      </div>

      {query.data && (
        <CreateDispatchDialog open={editing} onOpenChange={setEditing} farmId={id} dispatch={query.data} />
      )}

      {query.data ? (
        // key resets any half-typed reason when you move to another dispatch.
        <DispatchDetail key={query.data.id} dispatch={query.data} access={access} onAction={onAction} onEdit={() => setEditing(true)} />
      ) : query.isError ? (
        <Card role="alert" className="items-center gap-3 p-10 text-center">
          <p className="font-medium">
            {notFound ? "This dispatch doesn’t exist on this farm" : "This dispatch didn’t load"}
          </p>
          {notFound ? (
            <Button asChild variant="outline">
              <Link href={back}>Back to dispatches</Link>
            </Button>
          ) : (
            <Button variant="outline" onClick={() => query.refetch()}>Try again</Button>
          )}
        </Card>
      ) : (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-52 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      )}
      {query.data && access.canReadHistory && <DispatchHistory farmId={id} dispatchId={dispatchId} />}
    </div>
  );
}