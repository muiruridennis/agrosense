"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle } from "lucide-react";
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
import { useRemoveMember } from "@/lib/hooks/useFarmMembers";
import { FarmMember } from "@/types/farm-members";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";

const schema = z.object({
  reason: z.string().trim().max(300).optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  member: FarmMember | null;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function RemoveMemberDialog({ member, onOpenChange, farmId }: Props) {
  const mutation = useRemoveMember(farmId);
  const open = !!member;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { reason: "" },
  });

  const { register, handleSubmit, reset } = form;

  useEffect(() => {
    if (!member) reset();
  }, [member, reset]);

  const onSubmit = handleSubmit((values) => {
    if (!member) return;
    mutation.mutate(
      { memberId: member.id, reason: values.reason || undefined },
      { onSuccess: () => onOpenChange(false) },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Remove {member?.user.fullName}?</DialogTitle>
          <DialogDescription>
            They will lose access to this farm immediately. Their history stays
            intact.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-4`}>
            <div className="flex gap-2 rounded-md border border-danger/30 bg-danger-bg p-3">
              <AlertTriangle className="size-4 shrink-0 text-danger" />
              <p className="text-xs text-danger">
                You can add them back later. Their past records — expenses,
                daily entries, everything — will stay attached to them.
              </p>
            </div>

            <FormSection columns={1}>
              <FormField label="Reason (optional)" span="full">
                <Textarea
                  {...register("reason")}
                  rows={3}
                  maxLength={300}
                  placeholder="e.g. Left the farm"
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
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Removing..." : "Remove from farm"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
