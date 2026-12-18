"use client";

import { useEffect, useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowRightCircle } from "lucide-react";
import type {
  HealthAlert,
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

interface ConvertToIncidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  alert: HealthAlert;
  onConfirm: (data: {
    title: string;
    severity: IncidentSeverity;
    suspectedCategory: SuspectedCategory;
    description?: string;
  }) => void;
  isPending?: boolean;
}

function suggestSeverity(alert: HealthAlert): IncidentSeverity {
  if (alert.severity === "urgent") return "high";
  if (alert.severity === "warning") return "moderate";
  return "low";
}

function suggestCategory(alert: HealthAlert): SuspectedCategory {
  switch (alert.ruleKey) {
    case "mortality_spike":
    case "mortality_trend":
      return "sudden_deaths";
    case "egg_drop":
      return "production_drop";
    case "sick_ratio":
    case "compound_signals":
      return "unknown";
    default:
      return "unknown";
  }
}

function suggestTitle(alert: HealthAlert): string {
  const flockLabel = alert.flock?.displayName ?? alert.flock?.name ?? "flock";
  return `${alert.title} — ${flockLabel}`;
}

export function ConvertToIncidentDialog({
  open,
  onOpenChange,
  alert,
  onConfirm,
  isPending,
}: ConvertToIncidentDialogProps) {
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<IncidentSeverity>("moderate");
  const [category, setCategory] = useState<SuspectedCategory>("unknown");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (open) {
      setTitle(suggestTitle(alert));
      setSeverity(suggestSeverity(alert));
      setCategory(suggestCategory(alert));
      setDescription("");
    }
  }, [open, alert]);

  const trimmedTitle = title.trim();
  const canSubmit = trimmedTitle.length >= 3;

  const handleConfirm = () => {
    if (!canSubmit) return;
    onConfirm({
      title: trimmedTitle,
      severity,
      suspectedCategory: category,
      description: description.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-purple-100 p-2">
              <ArrowRightCircle className="h-5 w-5 text-purple-700" />
            </div>
            <DialogTitle>Convert to incident</DialogTitle>
          </div>
          <DialogDescription className="pt-3">
            An incident is a case file that tracks this problem across days,
            flocks, tasks, treatments, and a vet-confirmed diagnosis.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="incident-title" className="text-xs">
              Title
            </Label>
            <Input
              id="incident-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Respiratory distress in Layer Batch 001"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="incident-severity" className="text-xs">
                Severity
              </Label>
              <Select
                value={severity}
                onValueChange={(v) => setSeverity(v as IncidentSeverity)}
              >
                <SelectTrigger id="incident-severity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="incident-category" className="text-xs">
                Suspected category
              </Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as SuspectedCategory)}
              >
                <SelectTrigger id="incident-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="incident-description" className="text-xs">
              Description (optional)
            </Label>
            <Textarea
              id="incident-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What did you observe? What's your initial assessment?"
              rows={3}
              className="resize-none"
            />
          </div>

          <div className="rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">Affected flock:</span>{" "}
              {alert.flock?.displayName ?? alert.flock?.name ?? "Unknown"} will
              be added to this incident automatically. You can add more flocks
              later.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={!canSubmit || isPending}>
            {isPending ? "Creating…" : "Create incident"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}