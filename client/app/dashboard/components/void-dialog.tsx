"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
  FormField,
  FormSection,
  compactDialogClass,
  dialogBodyClass,
  dialogFooterClass,
} from "./form-primitives";

/** Shared void reason rule: required, max 300 — same as Inventory's voidRecordSchema. */
const reasonSchema = z.object({
  reason: z.string().trim().min(1, "A reason is required").max(300),
});
type ReasonValues = z.infer<typeof reasonSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  isPending?: boolean;
  onConfirm: (reason: string) => void;
}

export function VoidDialog({
  open,
  onOpenChange,
  title = "Void record",
  description = "The record stays in the audit trail but its effect is reversed.",
  confirmLabel = "Void",
  isPending,
  onConfirm,
}: Props) {
  const form = useForm<ReasonValues>({
    resolver: zodResolver(reasonSchema),
    defaultValues: { reason: "" },
  });

  useEffect(() => {
    if (!open) form.reset();
  }, [open, form]);

  const onSubmit = form.handleSubmit((v) => onConfirm(v.reason));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={compactDialogClass}>
        <DialogHeader className="border-b border-[var(--color-border)] px-4 py-4 sm:px-6">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className={dialogBodyClass}>
            <FormSection columns={1}>
              <FormField
                label="Reason"
                span="full"
                error={form.formState.errors.reason?.message}
              >
                <Textarea
                  {...form.register("reason")}
                  rows={3}
                  maxLength={300}
                  placeholder="Why is this being voided?"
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
              variant="destructive"
              className="h-11 sm:h-10"
              disabled={isPending}
            >
              {isPending ? "Voiding..." : confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}