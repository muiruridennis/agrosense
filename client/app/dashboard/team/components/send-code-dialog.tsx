"use client";

import { useState } from "react";
import { Send, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRegenerateCode } from "@/lib/hooks/useFarmMembers";
import { FarmMember, CreateMemberResult } from "@/types/farm-members";
import {
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";

interface Props {
  member: FarmMember | null;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  onHandover: (result: CreateMemberResult) => void;
}

export function SendCodeDialog({
  member,
  onOpenChange,
  farmId,
  onHandover,
}: Props) {
  const mutation = useRegenerateCode(farmId);
  const open = !!member;

  const handleSend = async (delivery: "sms" | "handover") => {
    if (!member) return;
    mutation.mutate(
      { memberId: member.id, delivery },
      {
        onSuccess: (data) => {
          onOpenChange(false);
          if (delivery === "handover" && data.loginCode) {
            // Reuse the same shape HandoverCodeModal expects
            onHandover({
              member,
              loginCode: data.loginCode,
              delivery: "handover",
              message: data.message,
            });
          }
          // sms → toast handles it in the hook
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Send a new login code</DialogTitle>
          <DialogDescription>
            {member?.user.fullName} hasn't logged in yet. How should we send the
            new code?
          </DialogDescription>
        </DialogHeader>

        <div className={`${dialogBodyClass} space-y-3`}>
          <button
            type="button"
            onClick={() => handleSend("sms")}
            disabled={mutation.isPending}
            className="flex w-full items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent-subtle/40 disabled:opacity-50"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary-text">
              <Send className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium">Send by SMS</p>
              <p className="mt-0.5 text-xs text-foreground-subtle">
                Delivered to their phone. Safest option.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSend("handover")}
            disabled={mutation.isPending}
            className="flex w-full items-start gap-3 rounded-lg border border-border p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent-subtle/40 disabled:opacity-50"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning-bg text-warning">
              <Eye className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium">Show me the code</p>
              <p className="mt-0.5 text-xs text-foreground-subtle">
                You'll see it once. Give it to them in person.
              </p>
            </div>
          </button>
        </div>

        <DialogFooter className={dialogFooterClass}>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:h-10 sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
