"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RotateCcw } from "lucide-react";
import { useResetNotificationPreferences } from "@/lib/hooks/settings/use-notification-mutations";

export function ResetForm() {
  const reset = useResetNotificationPreferences();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <Card className="flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm font-medium">Reset to defaults</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Restore all notification settings to the default values.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setConfirmOpen(true)}
          disabled={reset.isPending}
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          Reset
        </Button>
      </Card>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset notification preferences?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore all channels and quiet hours to their default
              values. You can change them again afterward.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reset.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                reset.mutate();
                setConfirmOpen(false);
              }}
              disabled={reset.isPending}
            >
              {reset.isPending ? "Resetting…" : "Reset"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}