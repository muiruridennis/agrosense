"use client";

import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateCategory } from "@/lib/hooks/settings/use-notification-mutations";
import type {
  CategoryPriority,
  CategoryFrequency,
  CategorySettings,
} from "@/lib/hooks/settings/use-notification-mutations";
import { Bell } from "lucide-react";

/**
 * Known categories get hand-written labels and descriptions. Unknown ones
 * (e.g. during development before the data migration runs) fall back to a
 * humanized version of the raw key so nothing looks broken.
 */
const CATEGORY_META: Record<string, { label: string; description: string }> = {
  HEALTH_ALERT: {
    label: "Health alerts",
    description: "When a flock health issue is detected",
  },
  HEALTH_INCIDENT_OPENED: {
    label: "New incidents",
    description: "When a case file is created for a health problem",
  },
  HEALTH_TASK_ASSIGNED: {
    label: "Task assignments",
    description: "When you're assigned a task in a health incident",
  },
  VACCINATION_DUE: {
    label: "Vaccination reminders",
    description: "When a scheduled vaccination is due",
  },
  VACCINATION_MISSED: {
    label: "Missed vaccinations",
    description: "When a vaccination was not administered on time",
  },
  PASSWORD_CHANGED: {
    label: "Password changes",
    description: "When your account password is changed",
  },
};

function formatCategoryKey(key: string): string {
  return key
    .replace(/[-_]/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

function categoryLabel(key: string): string {
  return CATEGORY_META[key]?.label ?? formatCategoryKey(key);
}

function categoryDescription(key: string): string | null {
  return CATEGORY_META[key]?.description ?? null;
}

const PRIORITY_OPTIONS: Array<{ value: CategoryPriority; label: string }> = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const FREQUENCY_OPTIONS: Array<{ value: CategoryFrequency; label: string }> = [
  { value: "instant", label: "Instant" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
];

interface CategoriesSectionProps {
  categories: Record<string, CategorySettings>;
}

export function CategoriesSection({ categories }: CategoriesSectionProps) {
  const updateCategory = useUpdateCategory();

  const entries = Object.entries(categories).sort(([a], [b]) =>
    a.localeCompare(b),
  );

  if (entries.length === 0) {
    return (
      <Card className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Categories</h2>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          No notification categories are configured yet.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="mb-1 flex items-center gap-2">
        <Bell className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Categories</h2>
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        Turn off what you don't want to hear about. Changes save immediately.
      </p>

      <div className="space-y-3">
        {entries.map(([key, settings]) => {
          const disabled = !settings.enabled;
          return (
            <div
              key={key}
              className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <Label className="text-sm font-medium">
                  {categoryLabel(key)}
                </Label>
                {categoryDescription(key) && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {categoryDescription(key)}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={settings.priority}
                  onValueChange={(value) =>
                    updateCategory.mutate({
                      category: key,
                      settings: { priority: value as CategoryPriority },
                    })
                  }
                  disabled={disabled || updateCategory.isPending}
                >
                  <SelectTrigger className="h-8 w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={settings.frequency}
                  onValueChange={(value) =>
                    updateCategory.mutate({
                      category: key,
                      settings: { frequency: value as CategoryFrequency },
                    })
                  }
                  disabled={disabled || updateCategory.isPending}
                >
                  <SelectTrigger className="h-8 w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Switch
                  checked={settings.enabled}
                  onCheckedChange={(checked) =>
                    updateCategory.mutate({
                      category: key,
                      settings: { enabled: checked },
                    })
                  }
                  disabled={updateCategory.isPending}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}