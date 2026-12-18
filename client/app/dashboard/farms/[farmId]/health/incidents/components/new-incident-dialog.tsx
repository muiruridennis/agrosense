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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import type {
  IncidentSeverity,
  SuspectedCategory,
} from "@/types/health";

const SEVERITY_OPTIONS: Array<{ value: IncidentSeverity; label: string }> = [
  { value: "low", label: "Low" },
  { value: "moderate", label: "Moderate" },
  { value: "high", label: "High" },
];

const CATEGORY_OPTIONS: Array<{ value: SuspectedCategory; label: string }> = [
  { value: "respiratory", label: "Respiratory" },
  { value: "digestive", label: "Digestive" },
  { value: "neurological", label: "Neurological" },
  { value: "sudden_deaths", label: "Sudden deaths" },
  { value: "production_drop", label: "Production drop" },
  { value: "skin_or_feathers", label: "Skin or feathers" },
  {
    value: "management_or_environment",
    label: "Management or environment",
  },
  { value: "unknown", label: "Unknown" },
];

const formSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title must be at most 150 characters"),
  description: z
    .string()
    .max(2000, "Description must be at most 2000 characters")
    .optional()
    .or(z.literal("")),
  severity: z.enum(["low", "moderate", "high"]),
  suspectedCategory: z.enum([
    "respiratory",
    "digestive",
    "neurological",
    "sudden_deaths",
    "production_drop",
    "skin_or_feathers",
    "management_or_environment",
    "unknown",
  ]),
  flockIds: z
    .array(z.string().uuid())
    .min(1, "Select at least one affected flock"),
});

type FormValues = z.infer<typeof formSchema>;

interface NewIncidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flocks: Array<{ id: string; displayName: string }>;
  onConfirm: (data: FormValues) => void;
  isPending?: boolean;
}

const DEFAULT_VALUES: FormValues = {
  title: "",
  description: "",
  severity: "moderate",
  suspectedCategory: "unknown",
  flockIds: [],
};

export function NewIncidentDialog({
  open,
  onOpenChange,
  flocks,
  onConfirm,
  isPending,
}: NewIncidentDialogProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onChange",
  });

  // Reset when the dialog opens (fresh form every time)
  useEffect(() => {
    if (open) {
      form.reset(DEFAULT_VALUES);
    }
  }, [open, form]);

  const handleSubmit = form.handleSubmit((values) => {
    onConfirm({
      ...values,
      description: values.description?.trim() || undefined,
    });
  });

  const selectedFlocks = form.watch("flockIds");

  const toggleFlock = (id: string) => {
    const current = form.getValues("flockIds");
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    form.setValue("flockIds", next, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Plus className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle>New incident</DialogTitle>
              <DialogDescription>
                Open a case file to track a health problem across days, flocks,
                tasks, and treatments. No alert required.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Suspected coccidiosis in Layer Batch 001"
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
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs">
                    Description (optional)
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What did you observe? What's your initial assessment?"
                      rows={3}
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="severity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">Severity</FormLabel>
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
                        {SEVERITY_OPTIONS.map((opt) => (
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
                name="suspectedCategory"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs">
                      Suspected category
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
                        {CATEGORY_OPTIONS.map((opt) => (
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
            </div>

            <FormField
              control={form.control}
              name="flockIds"
              render={() => (
                <FormItem>
                  <FormLabel className="text-xs">
                    Affected flocks (select at least one)
                  </FormLabel>
                  {flocks.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No active flocks on this farm.
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border p-3">
                      {flocks.map((f) => (
                        <label
                          key={f.id}
                          className="flex cursor-pointer items-center gap-2 rounded p-1.5 hover:bg-muted/50"
                        >
                          <Checkbox
                            checked={selectedFlocks.includes(f.id)}
                            onCheckedChange={() => toggleFlock(f.id)}
                          />
                          <span className="text-sm">{f.displayName}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {selectedFlocks.length > 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      {selectedFlocks.length} flock
                      {selectedFlocks.length === 1 ? "" : "s"} selected
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
              <p>
                You'll be able to record a diagnosis, add tasks, and log
                treatments once the incident is created. Timelines are
                append-only — every change is recorded.
              </p>
            </div>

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
                {isPending ? "Creating…" : "Create incident"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}