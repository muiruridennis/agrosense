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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Syringe } from "lucide-react";
import type { VaccinationSchedule } from "@/lib/hooks/vaccinations/use-vaccination-schedules";

const ROUTE_OPTIONS = [
  { value: "drinking_water", label: "Drinking water" },
  { value: "spray", label: "Spray" },
  { value: "eye_drop", label: "Eye drop" },
  { value: "injection", label: "Injection" },
  { value: "oral", label: "Oral" },
  { value: "other", label: "Other" },
];

const formSchema = z
  .object({
    vaccineName: z.string().trim().min(3).max(150),
    targetDisease: z.string().trim().max(150).optional().or(z.literal("")),
    vaccinationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
    route: z.enum(["drinking_water", "spray", "eye_drop", "injection", "oral", "other"]),
    birdsVaccinated: z.coerce.number().int().min(1).max(1_000_000),
    dose: z.string().trim().max(100).optional().or(z.literal("")),
    batchNumber: z.string().trim().max(100).optional().or(z.literal("")),
    expiryDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal("")),
    administeredBy: z.string().trim().max(150).optional().or(z.literal("")),
    notes: z.string().trim().max(2000).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    if (data.vaccinationDate > today) {
      ctx.addIssue({
        code: "custom",
        path: ["vaccinationDate"],
        message: "Cannot be in the future",
      });
    }
    if (data.expiryDate && data.expiryDate < data.vaccinationDate) {
      ctx.addIssue({
        code: "custom",
        path: ["expiryDate"],
        message: "Cannot be before the vaccination date",
      });
    }
  });

export type RecordFormValues = z.infer<typeof formSchema>;

interface NewRecordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: VaccinationSchedule | null;
  flockCurrentCount: number;
  onSubmit: (values: RecordFormValues, scheduleId: string | null) => void;
  isPending?: boolean;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function NewRecordDialog({
  open,
  onOpenChange,
  schedule,
  flockCurrentCount,
  onSubmit,
  isPending,
}: NewRecordDialogProps) {
  const emptyValues: RecordFormValues = {
    vaccineName: schedule?.vaccineName ?? "",
    targetDisease: schedule?.targetDisease ?? "",
    vaccinationDate: todayIso(),
    route: "drinking_water",
    birdsVaccinated: flockCurrentCount,
    dose: "",
    batchNumber: "",
    expiryDate: "",
    administeredBy: "",
    notes: "",
  };

  const form = useForm<RecordFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: emptyValues,
    mode: "onChange",
  });

  useEffect(() => {
    if (open) form.reset(emptyValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, schedule?.id, flockCurrentCount]);

  const handleSubmit = form.handleSubmit((values) =>
    onSubmit(values, schedule?.id ?? null),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Syringe className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle>Log vaccination</DialogTitle>
              <DialogDescription>
                Record what was actually administered.
                {schedule && ` Linked to schedule for ${schedule.scheduledDate}.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="vaccineName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Vaccine name</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={!!schedule} />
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
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <FormField
                control={form.control}
                name="vaccinationDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Date given</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="route"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Route</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ROUTE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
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
                name="birdsVaccinated"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Birds vaccinated</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={flockCurrentCount}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <FormField
                control={form.control}
                name="dose"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Dose (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. 1ml/L" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="batchNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Batch (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. BATCH-001" {...field} />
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
                    <FormLabel className="text-xs">Expiry (optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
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
                  <FormLabel className="text-xs">Administered by (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Dr. Otieno" {...field} />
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
                {isPending ? "Saving…" : "Log vaccination"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}