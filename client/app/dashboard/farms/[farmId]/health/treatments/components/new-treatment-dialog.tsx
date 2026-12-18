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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Pill, AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";
import type {
  PrescriberType,
  TreatmentRoute,
} from "@/types/health";

// ─── Constants ────────────────────────────────────────────────────────

const ROUTE_OPTIONS: Array<{ value: TreatmentRoute; label: string }> = [
  { value: "drinking_water", label: "Drinking water" },
  { value: "feed", label: "Feed" },
  { value: "injection", label: "Injection" },
  { value: "spray", label: "Spray" },
  { value: "oral", label: "Oral" },
  { value: "topical", label: "Topical" },
  { value: "other", label: "Other" },
];

const PRESCRIBER_OPTIONS: Array<{ value: PrescriberType; label: string }> = [
  { value: "veterinarian", label: "Veterinarian" },
  { value: "paraprofessional", label: "Paraprofessional" },
  { value: "agrovet_advice", label: "Agrovet advice" },
  { value: "self_unverified", label: "Self (unverified)" },
];

const REQUIRES_NAME: PrescriberType[] = [
  "veterinarian",
  "paraprofessional",
];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const dateRequired = z
  .string()
  .regex(DATE_REGEX, "Use YYYY-MM-DD format");
const dateOptional = z
  .string()
  .regex(DATE_REGEX)
  .optional()
  .or(z.literal(""));

// ─── Schema ───────────────────────────────────────────────────────────

const formSchema = z
  .object({
    flockId: z.string().uuid("Select a flock"),
    productName: z
      .string()
      .trim()
      .min(2, "At least 2 characters")
      .max(150, "At most 150 characters"),
    activeIngredient: z
      .string()
      .trim()
      .max(150)
      .optional()
      .or(z.literal("")),
    dose: z.string().trim().max(200).optional().or(z.literal("")),
    route: z.enum([
      "drinking_water",
      "feed",
      "injection",
      "spray",
      "oral",
      "topical",
      "other",
    ]),
    startDate: dateRequired,
    endDate: dateOptional,
    birdsTreated: z
      .union([z.coerce.number().int().min(1), z.literal("")])
      .optional(),
    prescriberType: z.enum([
      "veterinarian",
      "paraprofessional",
      "agrovet_advice",
      "self_unverified",
    ]),
    prescriberName: z.string().trim().max(150).optional().or(z.literal("")),
    notes: z.string().trim().max(2000).optional().or(z.literal("")),

    withdrawalDecision: z.enum(["dates", "unknown", "none"]),
    eggWithdrawalEndsOn: dateOptional,
    meatWithdrawalEndsOn: dateOptional,
    withdrawalSource: z.string().trim().max(200).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (
      REQUIRES_NAME.includes(data.prescriberType) &&
      !data.prescriberName?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["prescriberName"],
        message: "Name the veterinarian or paraprofessional",
      });
    }

    if (data.endDate && data.startDate && data.endDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date",
      });
    }

    if (data.withdrawalDecision === "dates") {
      if (!data.eggWithdrawalEndsOn && !data.meatWithdrawalEndsOn) {
        ctx.addIssue({
          code: "custom",
          path: ["eggWithdrawalEndsOn"],
          message: "Enter at least one withdrawal end date (egg or meat)",
        });
      }
      if (!data.withdrawalSource?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["withdrawalSource"],
          message: "Say where these dates came from (label, vet)",
        });
      }
      if (
        data.eggWithdrawalEndsOn &&
        data.startDate &&
        data.eggWithdrawalEndsOn < data.startDate
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["eggWithdrawalEndsOn"],
          message: "Egg withdrawal cannot end before treatment starts",
        });
      }
      if (
        data.meatWithdrawalEndsOn &&
        data.startDate &&
        data.meatWithdrawalEndsOn < data.startDate
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["meatWithdrawalEndsOn"],
          message: "Meat withdrawal cannot end before treatment starts",
        });
      }
    }

    if (data.withdrawalDecision === "none") {
      if (!data.withdrawalSource?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["withdrawalSource"],
          message: "Say where the 'no withdrawal' info came from",
        });
      }
    }
  });

export type TreatmentFormValues = z.infer<typeof formSchema>;

// ─── Public payload shape ─────────────────────────────────────────────

export interface NewTreatmentPayload {
  flockId: string;
  productName: string;
  activeIngredient?: string;
  dose?: string;
  route: TreatmentRoute;
  startDate: string;
  endDate?: string;
  birdsTreated?: number;
  prescriberType: PrescriberType;
  prescriberName?: string;
  notes?: string;
  eggWithdrawalEndsOn?: string;
  meatWithdrawalEndsOn?: string;
  withdrawalUnknown?: boolean;
  noWithdrawalPeriod?: boolean;
  withdrawalSource?: string;
}

/** Flatten the form state into the exact shape the backend expects. */
export function toTreatmentPayload(
  values: TreatmentFormValues,
): NewTreatmentPayload {
  return {
    flockId: values.flockId,
    productName: values.productName,
    activeIngredient: values.activeIngredient || undefined,
    dose: values.dose || undefined,
    route: values.route,
    startDate: values.startDate,
    endDate: values.endDate || undefined,
    birdsTreated:
      typeof values.birdsTreated === "number"
        ? values.birdsTreated
        : undefined,
    prescriberType: values.prescriberType,
    prescriberName: values.prescriberName || undefined,
    notes: values.notes || undefined,
    eggWithdrawalEndsOn:
      values.withdrawalDecision === "dates"
        ? values.eggWithdrawalEndsOn || undefined
        : undefined,
    meatWithdrawalEndsOn:
      values.withdrawalDecision === "dates"
        ? values.meatWithdrawalEndsOn || undefined
        : undefined,
    withdrawalUnknown: values.withdrawalDecision === "unknown" || undefined,
    noWithdrawalPeriod: values.withdrawalDecision === "none" || undefined,
    withdrawalSource: values.withdrawalSource || undefined,
  };
}

// ─── Component ────────────────────────────────────────────────────────

function todayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

interface NewTreatmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flocks: Array<{ id: string; displayName: string }>;
  onConfirm: (values: TreatmentFormValues) => void;
  isPending?: boolean;
}

export function NewTreatmentDialog({
  open,
  onOpenChange,
  flocks,
  onConfirm,
  isPending,
}: NewTreatmentDialogProps) {
  const defaultValues: TreatmentFormValues = {
    flockId: flocks[0]?.id ?? "",
    productName: "",
    activeIngredient: "",
    dose: "",
    route: "drinking_water",
    startDate: todayIso(),
    endDate: "",
    birdsTreated: "",
    prescriberType: "veterinarian",
    prescriberName: "",
    notes: "",
    withdrawalDecision: "dates",
    eggWithdrawalEndsOn: "",
    meatWithdrawalEndsOn: "",
    withdrawalSource: "",
  };

  const form = useForm<TreatmentFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: "onChange",
  });

  useEffect(() => {
    if (open) form.reset({ ...defaultValues, flockId: flocks[0]?.id ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const decision = form.watch("withdrawalDecision");
  const prescriberType = form.watch("prescriberType");
  const needsPrescriberName = REQUIRES_NAME.includes(prescriberType);

  const handleSubmit = form.handleSubmit(onConfirm);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Pill className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle>New treatment</DialogTitle>
              <DialogDescription>
                Record a treatment course with its withdrawal period. Withdrawal
                decisions are enforced — you cannot leave them blank.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* ── Product ── */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Product
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="flockId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Flock</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select flock" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {flocks.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.displayName}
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
                  name="productName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Product name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Oxytetracycline"
                          autoFocus
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="activeIngredient"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">
                      Active ingredient (optional)
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Oxytetracycline hydrochloride"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </section>

            {/* ── Administration ── */}
            <section className="space-y-3 border-t pt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Administration
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="route"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Route</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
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
                  name="dose"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        Dose (optional)
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. 1 g per litre for 5 days"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Start date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        End date (optional)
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
                  name="birdsTreated"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        Birds treated (optional)
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="e.g. 1500"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </section>

            {/* ── Prescriber ── */}
            <section className="space-y-3 border-t pt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Prescriber
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="prescriberType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        Prescriber type
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {PRESCRIBER_OPTIONS.map((opt) => (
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
                  name="prescriberName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        Prescriber name
                        {needsPrescriberName && (
                          <span className="ml-1 text-destructive">*</span>
                        )}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={
                            needsPrescriberName
                              ? "e.g. Dr. Otieno"
                              : "Optional for non-professional prescribers"
                          }
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </section>

            {/* ── Withdrawal (the critical block) ── */}
            <section className="space-y-3 border-t pt-6">
              <div className="rounded-lg border-2 border-orange-200 bg-orange-50/40 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-orange-900">
                    Withdrawal period (required)
                  </h3>
                </div>
                <p className="mb-3 text-xs text-orange-800">
                  This is a food-safety decision. What does the label or your
                  vet say about eggs and meat?
                </p>

                <FormField
                  control={form.control}
                  name="withdrawalDecision"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="space-y-2"
                        >
                          <div className="flex items-start space-x-2">
                            <RadioGroupItem
                              value="dates"
                              id="withdrawal-dates"
                              className="mt-0.5"
                            />
                            <div className="flex-1">
                              <label
                                htmlFor="withdrawal-dates"
                                className="cursor-pointer text-sm font-medium"
                              >
                                <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                                I know when withdrawal ends
                              </label>
                              <p className="text-xs text-muted-foreground">
                                Enter the egg and/or meat withdrawal end dates.
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start space-x-2">
                            <RadioGroupItem
                              value="unknown"
                              id="withdrawal-unknown"
                              className="mt-0.5"
                            />
                            <div className="flex-1">
                              <label
                                htmlFor="withdrawal-unknown"
                                className="cursor-pointer text-sm font-medium"
                              >
                                <HelpCircle className="mr-1 inline h-3.5 w-3.5 text-amber-600" />
                                Withdrawal period is unknown
                              </label>
                              <p className="text-xs text-muted-foreground">
                                Flock is flagged — no sales until confirmed.
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start space-x-2">
                            <RadioGroupItem
                              value="none"
                              id="withdrawal-none"
                              className="mt-0.5"
                            />
                            <div className="flex-1">
                              <label
                                htmlFor="withdrawal-none"
                                className="cursor-pointer text-sm font-medium"
                              >
                                <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                                The label or vet says there is none
                              </label>
                              <p className="text-xs text-muted-foreground">
                                No withdrawal required for this product.
                              </p>
                            </div>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Conditional: dates */}
                {decision === "dates" && (
                  <div className="mt-4 space-y-3 border-t border-orange-200 pt-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="eggWithdrawalEndsOn"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">
                              Egg withdrawal ends on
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
                        name="meatWithdrawalEndsOn"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs">
                              Meat withdrawal ends on
                            </FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* Conditional: source (dates or none) */}
                {(decision === "dates" || decision === "none") && (
                  <div className="mt-3">
                    <FormField
                      control={form.control}
                      name="withdrawalSource"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">
                            Where did this come from?{" "}
                            <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder='e.g. "product label", "Dr. Otieno"'
                              {...field}
                            />
                          </FormControl>
                          <FormDescription className="text-[10px]">
                            Required for audit — say where the figure came from.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>
            </section>

            {/* ── Notes ── */}
            <section className="space-y-3 border-t pt-6">
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Notes (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any context for future reference."
                        rows={3}
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </section>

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
                {isPending ? "Creating…" : "Create treatment"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
 