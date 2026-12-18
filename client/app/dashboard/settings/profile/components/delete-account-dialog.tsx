"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
  FormDescription,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle } from "lucide-react";
import { apiClient } from "@/lib/api/client";

const formSchema = z.object({
  password: z.string().min(1, "Password is required"),
  confirmation: z.literal("DELETE", {
    message: "Type DELETE in capital letters",
  }),
});

type FormValues = z.infer<typeof formSchema>;

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteAccountDialog({
  open,
  onOpenChange,
}: DeleteAccountDialogProps) {
  const queryClient = useQueryClient();
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { password: "", confirmation: "" },
    mode: "onChange",
  });

  useEffect(() => {
    if (open) form.reset({ password: "", confirmation: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      await apiClient.post("/settings/me/delete-account", values);
    },
    onSuccess: () => {
      toast.success(
        "Account scheduled for deletion. You have 30 days to change your mind.",
      );
      queryClient.invalidateQueries({ queryKey: ["settings", "me"] });
      onOpenChange(false);
      // Log them out — they can't do anything else anyway
      router.push("/login");
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not delete account");
    },
  });

  const handleSubmit = form.handleSubmit((values) => mutation.mutate(values));

  const confirmationValue = form.watch("confirmation");
  const canSubmit = confirmationValue === "DELETE" && form.formState.isValid;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-destructive/10 p-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>Delete account</DialogTitle>
              <DialogDescription>
                This is permanent after 30 days. Farm ownership will be
                transferred to another member. You can cancel within 30 days
                by logging back in.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="current-password"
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
              name="confirmation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">
                    Type DELETE to confirm
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="DELETE" autoComplete="off" {...field} />
                  </FormControl>
                  <FormDescription className="text-[11px]">
                    This confirms you understand the account will be permanently
                    deleted.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!canSubmit || mutation.isPending}
              >
                {mutation.isPending ? "Deleting…" : "Delete account"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}