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
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "lucide-react";

const formSchema = z.object({
  vaccineName: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .max(150, "At most 150 characters"),
  targetDisease: z.string().trim().max(150).optional().or(z.literal("")),
  scheduledDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  recommendedAgeWeeks: z
    .union([z.coerce.number().int().min(1).max(200), z.literal("")])
    .optional(),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type ScheduleFormValues = z.infer<typeof formSchema>;

interface NewScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ScheduleFormValues) => void;
  isPending?: boolean;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const DEFAULT_VALUES: ScheduleFormValues = {
  vaccineName: "",
  targetDisease: "",
  scheduledDate: "",
  recommendedAgeWeeks: "",
  notes: "",
};

export function NewScheduleDialog({
  open,
  onOpenChange,
  onSubmit,
  isPending,
}: NewScheduleDialogProps) {
  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onChange",
  });

  useEffect(() => {
    if (open) form.reset({ ...DEFAULT_VALUES, scheduledDate: todayIso() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = form.handleSubmit((values) =>
    onSubmit({
      ...values,
      recommendedAgeWeeks:
        typeof values.recommendedAgeWeeks === "number"
          ? values.recommendedAgeWeeks
          : undefined,
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle>New vaccination schedule</DialogTitle>
              <DialogDescription>
                Plan a vaccination. The target is this flock's current population.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <FormField
              control={form.control}
              name="vaccineName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Vaccine name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Newcastle LaSota" autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="targetDisease"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Target disease (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Newcastle Disease" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="scheduledDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Scheduled date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="recommendedAgeWeeks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Age (weeks, optional)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={200}
                        placeholder="e.g. 2"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} className="resize-none" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Creating…" : "Create schedule"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}