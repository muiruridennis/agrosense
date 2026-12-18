"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DeleteAccountDialog } from "./delete-account-dialog";

interface DangerZoneProps {
  deletionRequestedAt: string | null;
}

export function DangerZone({ deletionRequestedAt }: DangerZoneProps) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);

  const cancelMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post("/settings/me/cancel-deletion");
    },
    onSuccess: () => {
      toast.success("Account deletion cancelled");
      queryClient.invalidateQueries({ queryKey: ["settings", "me"] });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not cancel deletion");
    },
  });

  return (
    <Card className="border-destructive/30 p-6">
      <div className="mb-4 flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-destructive" />
        <h2 className="text-sm font-semibold text-destructive">Danger zone</h2>
      </div>

      {deletionRequestedAt ? (
        <div className="space-y-3">
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <p className="text-sm font-medium text-destructive">
              Account deletion scheduled
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Requested on{" "}
              {new Date(deletionRequestedAt).toLocaleDateString(undefined, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              . Your account and data will be anonymized 30 days after this
              date.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending ? "Cancelling…" : "Cancel deletion"}
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Delete account</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Your account will be permanently deleted after a 30-day grace
              period. Farm ownership will be transferred to another member.
            </p>
          </div>
          <Button
            variant="destructive"
            onClick={() => setDialogOpen(true)}
            className="shrink-0"
          >
            <Trash2 className="mr-1.5 h-4 w-4" />
            Delete account
          </Button>
        </div>
      )}

      <DeleteAccountDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </Card>
  );
}
