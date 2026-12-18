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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateMember } from "@/lib/hooks/useFarmMembers";
import { FarmMemberRole, CreateMemberResult } from "@/types/farm-members";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";
import { Eye, Send } from "lucide-react";
import { ChoiceCardGroup } from "./choice-card-group";

const schema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  phone: z.string().trim().min(1, "Phone number is required").max(20),
  role: z.enum([FarmMemberRole.MANAGER, FarmMemberRole.WORKER]),
  delivery: z.enum(["sms", "handover"]),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  /** Called when delivery is 'handover' — parent shows the code modal. */
  onHandover: (result: CreateMemberResult) => void;
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  farmId,
  onHandover,
}: Props) {
  const mutation = useCreateMember(farmId);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      phone: "",
      role: FarmMemberRole.WORKER,
      delivery: "handover",
      notes: "",
    },
  });

  const { control, register, watch, handleSubmit, reset, formState } = form;
  const delivery = watch("delivery");

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      {
        name: values.name,
        phone: values.phone,
        role: values.role,
        delivery: values.delivery,
        notes: values.notes || undefined,
      },
      {
        onSuccess: (data) => {
          reset();
          onOpenChange(false);
          if (data.delivery === "handover") {
            onHandover(data);
          }
          // sms / not_required → toast handles it in the hook
          // sms_failed / blocked → caller sees delivery field, shows a warning
          if (data.delivery === "sms_failed" || data.delivery === "blocked") {
            // Toast is fired here (more context than the generic one)
            // You could also show a dialog; for now, toast suffices.
          }
        },
      },
    );
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Invite member</DialogTitle>
          <DialogDescription>
            Add a manager or worker to this farm. They'll receive a one-time
            login code.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-6`}>
            <FormSection title="Who" columns={2}>
              <FormField
                label="Full name"
                span="2"
                error={formState.errors.name?.message}
              >
                <Input
                  {...register("name")}
                  placeholder="e.g. Peter Mwangi"
                  maxLength={100}
                  className={touchInputClass}
                  autoFocus
                />
              </FormField>
              <FormField
                label="Phone number"
                span="2"
                error={formState.errors.phone?.message}
              >
                <Input
                  {...register("phone")}
                  placeholder="e.g. 0712 345 678"
                  maxLength={20}
                  className={touchInputClass}
                />
              </FormField>
            </FormSection>

            <FormSection title="Role" columns={2}>
              <FormField label="Role">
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
              <FormField label="Notes (optional)">
                <Input
                  {...register("notes")}
                  placeholder="e.g. Works on weekends"
                  maxLength={500}
                  className={touchInputClass}
                />
              </FormField>
            </FormSection>

            <FormSection title="Login code delivery" columns={1}>
              <Controller
                control={control}
                name="delivery"
                render={({ field }) => (
                  <ChoiceCardGroup
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      {
                        value: "sms",
                        icon: Send,
                        title: "Send by SMS",
                        description:
                          "The code goes to their phone. Safest option.",
                        badge:
                          field.value === "sms" ? undefined : "Recommended",
                      },
                      {
                        value: "handover",
                        icon: Eye,
                        title: "Show me the code",
                        description:
                          "You'll see the code once. Give it to them in person.",
                      },
                    ]}
                  />
                )}
              />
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
              {mutation.isPending ? "Inviting..." : "Invite member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
