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
import { AlertTriangle } from "lucide-react";
import { useDeleteFarm } from "@/lib/hooks/settings/use-delete-farm";

const formSchema = z.object({
  confirmation: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

interface DeleteFarmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  farmName: string;
}

export function DeleteFarmDialog({
  open,
  onOpenChange,
  farmId,
  farmName,
}: DeleteFarmDialogProps) {
  const deleteFarm = useDeleteFarm(farmId);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { confirmation: "" },
    mode: "onChange",
  });

  useEffect(() => {
    if (open) form.reset({ confirmation: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const confirmation = form.watch("confirmation");
  const canSubmit = confirmation === farmName;

  const handleSubmit = form.handleSubmit(() => {
    deleteFarm.mutate({ confirmation });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-destructive/10 p-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogTitle>Delete {farmName}?</DialogTitle>
              <DialogDescription>
                This permanently deletes the farm and all its data. Flocks,
                records, health alerts, treatments, vaccinations, and financial
                entries will all be gone.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <FormField
              control={form.control}
              name="confirmation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">
                    Type <span className="font-mono">{farmName}</span> to confirm
                  </FormLabel>
                  <FormControl>
                    <Input placeholder={farmName} autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              <p className="font-medium">This will fail if:</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                <li>The farm has other members (remove them first)</li>
                <li>The farm has active flocks (close or remove them first)</li>
              </ul>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={deleteFarm.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={!canSubmit || deleteFarm.isPending}
              >
                {deleteFarm.isPending ? "Deleting…" : "Delete farm"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}