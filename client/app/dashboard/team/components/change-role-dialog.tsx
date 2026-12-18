"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateMember } from "@/lib/hooks/useFarmMembers";
import { FarmMember, FarmMemberRole } from "@/types/farm-members";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";

const schema = z.object({
  role: z.enum([FarmMemberRole.MANAGER, FarmMemberRole.WORKER]),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  member: FarmMember | null;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function ChangeRoleDialog({ member, onOpenChange, farmId }: Props) {
  const mutation = useUpdateMember(farmId);
  const open = !!member;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      role:
        member?.role === FarmMemberRole.MANAGER
          ? FarmMemberRole.MANAGER
          : FarmMemberRole.WORKER,
    },
  });

  const { control, handleSubmit, reset } = form;

  useEffect(() => {
    if (member) {
      reset({
        role:
          member.role === FarmMemberRole.MANAGER
            ? FarmMemberRole.MANAGER
            : FarmMemberRole.WORKER,
      });
    }
  }, [member, reset]);

  const onSubmit = handleSubmit((values) => {
    if (!member) return;
    mutation.mutate(
      { memberId: member.id, data: { role: values.role } },
      { onSuccess: () => onOpenChange(false) },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            Update what {member?.user.fullName} can do on this farm.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-4`}>
            <FormSection columns={1}>
              <FormField label="New role">
                <Controller
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className={touchInputClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={FarmMemberRole.MANAGER}>
                          Manager — full access except ownership
                        </SelectItem>
                        <SelectItem value={FarmMemberRole.WORKER}>
                          Worker — records and read-only access
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </FormSection>

            {member?.role !== form.watch("role") && (
              <p className="rounded-md border border-border bg-background-subtle p-3 text-xs text-foreground-muted">
                {form.watch("role") === FarmMemberRole.MANAGER
                  ? `${member?.user.fullName} will be able to add and manage workers, record purchases, and access reports.`
                  : `${member?.user.fullName} will only be able to record daily entries and view reports.`}
              </p>
            )}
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
              {mutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
