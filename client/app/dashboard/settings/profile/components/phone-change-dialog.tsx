"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Phone, ShieldCheck } from "lucide-react";
import {
  useRequestPhoneChange,
  useConfirmPhoneChange,
  useCancelPhoneChange,
} from "@/lib/hooks/settings/use-phone-change";

const requestSchema = z.object({
  newPhone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{6,14}$/, {
      message: "Use international format: +254712345678",
    }),
});

const confirmSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

type RequestValues = z.infer<typeof requestSchema>;
type ConfirmValues = z.infer<typeof confirmSchema>;

interface PhoneChangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPhone: string | null;
}

export function PhoneChangeDialog({
  open,
  onOpenChange,
  currentPhone,
}: PhoneChangeDialogProps) {
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [pendingPhone, setPendingPhone] = useState<string>("");

  const requestMutation = useRequestPhoneChange();
  const confirmMutation = useConfirmPhoneChange();
  const cancelMutation = useCancelPhoneChange();

  const requestForm = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: { newPhone: "" },
    mode: "onChange",
  });

  const confirmForm = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    defaultValues: { code: "" },
    mode: "onChange",
  });

  useEffect(() => {
    if (open) {
      setStep("request");
      setPendingPhone("");
      requestForm.reset({ newPhone: "" });
      confirmForm.reset({ code: "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleRequest = requestForm.handleSubmit((values) => {
    requestMutation.mutate(values.newPhone, {
      onSuccess: () => {
        setPendingPhone(values.newPhone);
        setStep("confirm");
      },
    });
  });

  const handleConfirm = confirmForm.handleSubmit((values) => {
    confirmMutation.mutate(values.code, {
      onSuccess: () => {
        onOpenChange(false);
      },
    });
  });

  const handleBack = () => {
    cancelMutation.mutate(undefined, {
      onSuccess: () => {
        setStep("request");
        confirmForm.reset({ code: "" });
      },
    });
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen && step === "confirm") {
      // Cancel the pending change if they close mid-flow
      cancelMutation.mutate();
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {step === "request" ? (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-primary/10 p-2">
                  <Phone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <DialogTitle>Change phone number</DialogTitle>
                  <DialogDescription>
                    We'll send a verification code to your new number.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <Form {...requestForm}>
              <form onSubmit={handleRequest} className="space-y-3">
                <div className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
                  Current number:{" "}
                  <span className="font-medium text-foreground">
                    {currentPhone ?? "not set"}
                  </span>
                </div>

                <FormField
                  control={requestForm.control}
                  name="newPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">New phone number</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="+254712345678"
                          autoComplete="tel"
                          autoFocus
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleClose(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={requestMutation.isPending}>
                    {requestMutation.isPending ? "Sending…" : "Send code"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-primary/10 p-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <DialogTitle>Enter verification code</DialogTitle>
                  <DialogDescription>
                    We sent a 6-digit code to{" "}
                    <span className="font-medium text-foreground">
                      {pendingPhone}
                    </span>
                    . It expires in 10 minutes.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <Form {...confirmForm}>
              <form onSubmit={handleConfirm} className="space-y-3">
                <FormField
                  control={confirmForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Code</FormLabel>
                      <FormControl>
                        <Input
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          autoFocus
                          className="text-center text-lg tracking-widest tabular-nums"
                          {...field}
                          onChange={(e) =>
                            field.onChange(e.target.value.replace(/\D/g, ""))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter className="flex-row-reverse gap-2 sm:justify-between">
                  <Button
                    type="submit"
                    disabled={
                      confirmMutation.isPending ||
                      confirmForm.watch("code").length !== 6
                    }
                  >
                    {confirmMutation.isPending ? "Verifying…" : "Verify"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleBack}
                    disabled={cancelMutation.isPending}
                  >
                    ← Change number
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}