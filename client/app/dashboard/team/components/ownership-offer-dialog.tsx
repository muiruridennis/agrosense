"use client";

import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { AlertTriangle, Shield, Clock } from "lucide-react";
import { useOfferOwnership } from "@/lib/hooks/useFarmMembers";
import { formatExpiresIn } from "@/utils/farm-members.utils";
import {
  FormField,
  FormSection,
  dialogBodyClass,
  dialogFooterClass,
  responsiveDialogClass,
  touchInputClass,
} from "@/app/dashboard/farms/[farmId]/inventory/components/form-primitives";

const schema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .max(20, "Phone number is too long"),
  password: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  /** The member who will be offered ownership (for prefill / display) */
  memberName?: string;
  memberPhone?: string;
}

export function OwnershipOfferDialog({
  open,
  onOpenChange,
  farmId,
  memberName,
  memberPhone,
}: Props) {
  const mutation = useOfferOwnership(farmId);
  const [showSuccess, setShowSuccess] = useState<{
    toName: string | null;
    expiresAt: string;
    phone: string;
  } | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      phone: memberPhone ?? "",
      password: "",
    },
  });

  const { register, handleSubmit, reset, formState } = form;

  useEffect(() => {
    if (open) {
      reset({ phone: memberPhone ?? "", password: "" });
      setShowSuccess(null);
    }
  }, [open, memberPhone, reset]);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(
      { phone: values.phone, password: values.password || undefined },
      {
        onSuccess: (data) => {
          setShowSuccess({
            toName: data.toName,
            expiresAt: data.expiresAt,
            phone: data.toPhone,
          });
        },
      },
    );
  });

  const handleClose = () => {
    if (mutation.isPending) return;
    reset();
    setShowSuccess(null);
    onOpenChange(false);
  };

  // ── Success view ───────────────────────────────────────────────
  if (showSuccess) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className={responsiveDialogClass}>
          <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
            <div className="flex gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-success-bg text-success">
                <Shield className="size-5" />
              </div>
              <div>
                <DialogTitle>Ownership offer sent</DialogTitle>
                <DialogDescription>
                  {showSuccess.toName ?? "The recipient"} must accept the offer
                  before anything changes. Nothing has changed yet.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className={`${dialogBodyClass} space-y-4`}>
            <div className="rounded-md border border-border bg-background-subtle p-3 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground-subtle">Offered to</span>
                <span className="font-medium text-foreground">
                  {showSuccess.toName ?? "—"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground-subtle">Phone</span>
                <span className="font-mono text-xs text-foreground">
                  {showSuccess.phone}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground-subtle">Expires in</span>
                <span className="font-medium text-foreground">
                  {formatExpiresIn(showSuccess.expiresAt)}
                </span>
              </div>
            </div>

            <div className="rounded-md border border-border bg-background-subtle p-3">
              <p className="text-xs text-foreground-muted">
                <span className="font-medium text-foreground">
                  What happens next:
                </span>{" "}
                {showSuccess.toName ?? "They"} opens AgroSense, goes to their
                ownership offers, and accepts. Only then do you become a manager
                and they become the owner.
              </p>
            </div>
          </div>

          <DialogFooter className={dialogFooterClass}>
            <Button
              type="button"
              className="h-11 w-full sm:h-10 sm:w-auto"
              onClick={handleClose}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // ── Form view ──────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className={responsiveDialogClass}>
        <DialogHeader className="border-b border-border px-4 py-4 sm:px-6">
          <DialogTitle>Offer ownership</DialogTitle>
          <DialogDescription>
            Transfer this farm to another person. They must accept before
            anything changes.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={onSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className={`${dialogBodyClass} space-y-5`}>
            {/* Warning */}
            <div className="flex gap-2 rounded-md border border-warning/30 bg-warning-bg p-3">
              <AlertTriangle className="size-4 shrink-0 text-warning" />
              <p className="text-xs text-warning">
                When they accept, you will become a <strong>manager</strong> and
                they will become the <strong>owner</strong>. You can only do
                this if you are the current owner.
              </p>
            </div>

            <FormSection title="Who will own the farm" columns={1}>
              <FormField
                label="Their phone number"
                error={formState.errors.phone?.message}
              >
                <Input
                  type="tel"
                  placeholder="e.g. 0722 000 000"
                  className={touchInputClass}
                  autoFocus={!memberPhone}
                  {...register("phone")}
                />
                <p className="text-xs text-foreground-subtle">
                  Must belong to an existing AgroSense account with a password.
                  They can&apos;t be a member of another farm with a pending
                  invitation.
                </p>
              </FormField>
            </FormSection>

            {/* If OWNER_REAUTH is bound, this is required. Safe to leave blank otherwise. */}
            <FormSection title="Confirm it's you (optional)" columns={1}>
              <FormField label="Your password" span="full">
                <Input
                  type="password"
                  placeholder="Enter your password"
                  className={touchInputClass}
                  autoComplete="current-password"
                  {...register("password")}
                />
                <p className="text-xs text-foreground-subtle">
                  Required if your farm requires re-authentication for ownership
                  transfers. Otherwise you can leave this blank.
                </p>
              </FormField>
            </FormSection>

            <div className="flex items-center gap-2 rounded-md bg-background-subtle p-3 text-xs text-foreground-muted">
              <Clock className="size-3.5 shrink-0 text-foreground-subtle" />
              <span>
                The offer expires in <strong>72 hours</strong>. If they
                don&apos;t respond in time, nothing changes.
              </span>
            </div>
          </div>

          <DialogFooter className={dialogFooterClass}>
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-10"
              onClick={handleClose}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-11 sm:h-10"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Sending offer..." : "Send offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
