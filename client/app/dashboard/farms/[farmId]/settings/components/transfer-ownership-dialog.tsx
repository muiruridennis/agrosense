"use client";

import { useEffect } from "react";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRightLeft } from "lucide-react";
import { useOfferOwnership } from "@/lib/hooks/settings/use-ownership-transfer";

const formSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{6,14}$/, {
      message: "Use international format: +254712345678",
    }),
  password: z.string().min(1, "Password is required to confirm"),
});

type FormValues = z.infer<typeof formSchema>;

interface TransferOwnershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
}

export function TransferOwnershipDialog({
  open,
  onOpenChange,
  farmId,
}: TransferOwnershipDialogProps) {
  const offer = useOfferOwnership(farmId, () => onOpenChange(false));

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { phone: "", password: "" },
    mode: "onChange",
  });

  useEffect(() => {
    if (open) form.reset({ phone: "", password: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = form.handleSubmit((values) => offer.mutate(values));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle>Transfer ownership</DialogTitle>
              <DialogDescription>
                Send an ownership offer to another AgroSense user. They must
                accept within 72 hours. If they accept, you become a manager.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">
                    Recipient's phone number
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="tel"
                      placeholder="+254712345678"
                      autoFocus
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">
                    Confirm your password
                  </FormLabel>
                  <FormControl>
                    <Input type="password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-medium">Before you continue</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                <li>The recipient must have an AgroSense account with a password set.</li>
                <li>You'll be demoted to manager once they accept.</li>
                <li>You can cancel the offer before they accept.</li>
              </ul>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={offer.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={offer.isPending}>
                {offer.isPending ? "Sending…" : "Send offer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}