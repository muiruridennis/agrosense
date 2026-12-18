// .../vaccinations/VaccinationScheduleDialog.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

import {
  useCreateVaccinationSchedule,
  useUpdateVaccinationSchedule,
  type VaccinationSchedule,
} from "@/lib/hooks/useVaccinations";

/* ── Common vaccines offered as suggestions ─────────────────── */

const COMMON_VACCINES = [
  { name: "Newcastle (ND)", disease: "Newcastle disease" },
  { name: "Gumboro (IBD)", disease: "Infectious bursal disease" },
  { name: "Infectious Bronchitis (IB)", disease: "Infectious bronchitis" },
  { name: "Fowl Typhoid", disease: "Fowl typhoid" },
  { name: "Fowl Pox", disease: "Fowl pox" },
  { name: "Marek's", disease: "Marek's disease" },
  { name: "Avian Influenza", disease: "Avian influenza" },
];

/* ── Schema ─────────────────────────────────────────────────── */

const schema = z.object({
  vaccineName: z.string().trim().min(1, "Vaccine name is required").max(150),
  targetDisease: z.string().trim().max(150).optional(),
  scheduledDate: z.string().min(1, "Scheduled date is required"),
  recommendedAgeWeeks: z.coerce.number().int().min(0).max(200).optional(),
  notes: z.string().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  flockId: string;
  editingSchedule?: VaccinationSchedule | null;
}

export function VaccinationScheduleDialog({
  open,
  onOpenChange,
  farmId,
  flockId,
  editingSchedule,
}: Props) {
  const isEditing = !!editingSchedule;

  const createMutation = useCreateVaccinationSchedule(farmId, flockId);
  const updateMutation = useUpdateVaccinationSchedule(farmId, flockId);
  const isPending = isEditing
    ? updateMutation.isPending
    : createMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      vaccineName: "",
      targetDisease: "",
      scheduledDate: new Date().toISOString().slice(0, 10),
      recommendedAgeWeeks: undefined,
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;

    if (editingSchedule) {
      form.reset({
        vaccineName: editingSchedule.vaccineName,
        targetDisease: editingSchedule.targetDisease ?? "",
        scheduledDate: editingSchedule.scheduledDate.slice(0, 10),
        recommendedAgeWeeks: editingSchedule.recommendedAgeWeeks ?? undefined,
        notes: editingSchedule.notes ?? "",
      });
    } else {
      form.reset({
        vaccineName: "",
        targetDisease: "",
        scheduledDate: new Date().toISOString().slice(0, 10),
        recommendedAgeWeeks: undefined,
        notes: "",
      });
    }
  }, [open, editingSchedule, form]);

  const onSubmit = async (values: FormValues) => {
    const payload = {
      vaccineName: values.vaccineName.trim(),
      targetDisease: values.targetDisease?.trim() || undefined,
      scheduledDate: values.scheduledDate,
      recommendedAgeWeeks: values.recommendedAgeWeeks,
      notes: values.notes?.trim() || undefined,
    };

    if (isEditing && editingSchedule) {
      await updateMutation.mutateAsync({
        scheduleId: editingSchedule.id,
        data: payload,
      });
    } else {
      await createMutation.mutateAsync(payload);
    }

    onOpenChange(false);
  };

  const vaccineName = form.watch("vaccineName");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit vaccination schedule" : "Schedule a vaccination"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the scheduled details."
              : "Plan the next vaccination for this flock."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Quick-pick common vaccines */}
            {!isEditing && (
              <div className="flex flex-wrap gap-1.5">
                {COMMON_VACCINES.map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => {
                      form.setValue("vaccineName", v.name, {
                        shouldValidate: true,
                      });
                      if (!form.getValues("targetDisease")) {
                        form.setValue("targetDisease", v.disease);
                      }
                    }}
                    className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground-muted transition-colors hover:border-primary hover:text-primary"
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            )}

            <FormField
              control={form.control}
              name="vaccineName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Vaccine <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Newcastle (ND)" {...field} />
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
                  <FormLabel>Target disease</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Newcastle disease"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="scheduledDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Scheduled date <span className="text-destructive">*</span>
                  </FormLabel>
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
                  <FormLabel>Recommended age (weeks)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      max={200}
                      placeholder="e.g. 3"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormDescription>
                    Optional — reminds you what flock age this targets.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Any extra context…"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? "Saving…"
                  : isEditing
                    ? "Save changes"
                    : "Schedule"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}