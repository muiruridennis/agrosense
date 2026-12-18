// .../vaccinations/VaccinationRecordDialog.tsx
"use client";

import { useEffect } from "react";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  useCreateVaccinationRecord,
  type CreateVaccinationRecordInput,
  type VaccinationRecord,
  type VaccinationRoute,
  type VaccinationSchedule,
} from "@/lib/hooks/useVaccinations";

import { ROUTE_LABEL } from "./VaccinationLabels";

/* ── Schema ─────────────────────────────────────────────────── */

const schema = z.object({
  vaccineName: z.string().trim().min(1, "Vaccine name is required").max(150),
  targetDisease: z.string().trim().max(150).optional(),
  vaccinationDate: z.string().min(1, "Vaccination date is required"),
  dose: z.string().trim().max(100).optional(),
  route: z.enum([
    "drinking_water",
    "spray",
    "eye_drop",
    "injection",
    "oral",
    "other",
  ]),
  birdsVaccinated: z.coerce.number().int().min(1, "At least 1 bird"),
  batchNumber: z.string().trim().max(100).optional(),
  expiryDate: z.string().optional(),
  administeredBy: z.string().trim().max(150).optional(),
  notes: z.string().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  farmId: string;
  flockId: string;
  flockCurrentCount: number;
  /** When opened from "Mark as given" on a schedule, prefill from it. */
  prefillFromSchedule?: VaccinationSchedule | null;
  /** When editing an existing record. */
  editingRecord?: VaccinationRecord | null;
}

export function VaccinationRecordDialog({
  open,
  onOpenChange,
  farmId,
  flockId,
  flockCurrentCount,
  prefillFromSchedule,
  editingRecord,
}: Props) {
  const createMutation = useCreateVaccinationRecord(farmId, flockId);
  const isPending = createMutation.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      vaccineName: "",
      targetDisease: "",
      vaccinationDate: new Date().toISOString().slice(0, 10),
      dose: "",
      route: "drinking_water",
      birdsVaccinated: flockCurrentCount,
      batchNumber: "",
      expiryDate: "",
      administeredBy: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;

    if (editingRecord) {
      form.reset({
        vaccineName: editingRecord.vaccineName,
        targetDisease: editingRecord.targetDisease ?? "",
        vaccinationDate: editingRecord.vaccinationDate.slice(0, 10),
        dose: editingRecord.dose ?? "",
        route: editingRecord.route,
        birdsVaccinated: editingRecord.birdsVaccinated,
        batchNumber: editingRecord.batchNumber ?? "",
        expiryDate: editingRecord.expiryDate?.slice(0, 10) ?? "",
        administeredBy: editingRecord.administeredBy ?? "",
        notes: editingRecord.notes ?? "",
      });
      return;
    }

    if (prefillFromSchedule) {
      form.reset({
        vaccineName: prefillFromSchedule.vaccineName,
        targetDisease: prefillFromSchedule.targetDisease ?? "",
        vaccinationDate: new Date().toISOString().slice(0, 10),
        dose: "",
        route: "drinking_water",
        birdsVaccinated:
          prefillFromSchedule.targetBirds || flockCurrentCount,
        batchNumber: "",
        expiryDate: "",
        administeredBy: "",
        notes: "",
      });
      return;
    }

    form.reset({
      vaccineName: "",
      targetDisease: "",
      vaccinationDate: new Date().toISOString().slice(0, 10),
      dose: "",
      route: "drinking_water",
      birdsVaccinated: flockCurrentCount,
      batchNumber: "",
      expiryDate: "",
      administeredBy: "",
      notes: "",
    });
  }, [open, editingRecord, prefillFromSchedule, flockCurrentCount, form]);

  const onSubmit = async (values: FormValues) => {
    const payload: CreateVaccinationRecordInput = {
      scheduleId: prefillFromSchedule?.id ?? editingRecord?.scheduleId ?? undefined,
      vaccineName: values.vaccineName.trim(),
      targetDisease: values.targetDisease?.trim() || undefined,
      vaccinationDate: values.vaccinationDate,
      dose: values.dose?.trim() || undefined,
      route: values.route,
      birdsVaccinated: values.birdsVaccinated,
      batchNumber: values.batchNumber?.trim() || undefined,
      expiryDate: values.expiryDate || undefined,
      administeredBy: values.administeredBy?.trim() || undefined,
      notes: values.notes?.trim() || undefined,
    };

    await createMutation.mutateAsync(payload);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record a vaccination</DialogTitle>
          <DialogDescription>
            Log what was actually administered to this flock.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="vaccinationDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Date <span className="text-destructive">*</span>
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
                name="birdsVaccinated"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Birds vaccinated{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input type="number" min={1} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="route"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Route</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(
                          Object.keys(ROUTE_LABEL) as VaccinationRoute[]
                        ).map((r) => (
                          <SelectItem key={r} value={r}>
                            {ROUTE_LABEL[r]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dose"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dose</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. 0.5ml, 2 drops"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="batchNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Batch number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. A1-2026"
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
                name="expiryDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vaccine expiry</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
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
              name="administeredBy"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Administered by</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. John Kamau"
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
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Any observations…"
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
                {isPending ? "Saving…" : "Record vaccination"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}