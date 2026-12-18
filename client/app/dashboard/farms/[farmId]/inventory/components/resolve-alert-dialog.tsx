"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  ResolveAlertFormValues,
  resolveAlertSchema,
} from "@/lib/schemas/inventory.schemas";
import { useResolveAlert } from "@/lib/hooks/useInventory";
import { StockAlert } from "@/types/inventory";
import {
  FormField,
  FormSection,
  compactDialogClass,
  dialogBodyClass,
  dialogFooterClass,
} from "./form-primitives";

interface Props {
  alert: StockAlert | null;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function ResolveAlertDialog({ alert, onOpenChange, farmId }: Props) {
  const mutation = useResolveAlert(farmId);
  const form = useForm<ResolveAlertFormValues>({
    resolver: zodResolver(resolveAlertSchema),
    defaultValues: { notes: "" },
  });

  useEffect(() => {
    if (!alert) form.reset();
  }, [alert, form]);

  const onSubmit = form.handleSubmit((v) => {
    if (!alert) return;
    mutation.mutate(
      { alertId: alert.id, data: { notes: v.notes || undefined } },
      {
        onSuccess: () => {
          form.reset();
          onOpenChange(false);
        },
      },
    );
  });

  return (
    <Dialog open={!!alert} onOpenChange={onOpenChange}>
      <DialogContent className={compactDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>Resolve alert</DialogTitle>
          <DialogDescription>{alert?.message ?? ""}</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className={dialogBodyClass}>
            <FormSection columns={1}>
              <FormField label="Resolution notes (optional)" span="full">
                <Textarea
                  {...form.register("notes")}
                  rows={3}
                  maxLength={500}
                  placeholder="What did you do to resolve this?"
                />
              </FormField>
            </FormSection>
          </div>
          <DialogFooter className={dialogFooterClass}>
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-10"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-11 sm:h-10"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Resolving..." : "Resolve"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}