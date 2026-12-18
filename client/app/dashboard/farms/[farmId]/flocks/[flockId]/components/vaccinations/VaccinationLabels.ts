
import type { VaccinationRoute, VaccinationStatus } from "@/lib/hooks/useVaccinations";

export const ROUTE_LABEL: Record<VaccinationRoute, string> = {
  drinking_water: "Drinking water",
  spray: "Spray",
  eye_drop: "Eye drop",
  injection: "Injection",
  oral: "Oral",
  other: "Other",
};

export const STATUS_LABEL: Record<VaccinationStatus, string> = {
  pending: "Pending",
  completed: "Completed",
  missed: "Missed",
  cancelled: "Cancelled",
};

export const STATUS_STYLE: Record<
  VaccinationStatus,
  { bg: string; text: string; border: string }
> = {
  pending: {
    bg: "bg-info-bg/50",
    text: "text-info",
    border: "border-info/25",
  },
  completed: {
    bg: "bg-success-bg/50",
    text: "text-success",
    border: "border-success/25",
  },
  missed: {
    bg: "bg-danger-bg/50",
    text: "text-danger",
    border: "border-danger/25",
  },
  cancelled: {
    bg: "bg-background-subtle",
    text: "text-foreground-subtle",
    border: "border-border",
  },
};

/* Relative-time helper for schedule dates. */
export function relativeDayLabel(dateIso: string): string {
  const target = new Date(dateIso);
  target.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffMs = target.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / 86_400_000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
  if (diffDays <= 7) return `in ${diffDays} days`;

  return target.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function isPast(dateIso: string): boolean {
  const target = new Date(dateIso);
  target.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return target < today;
}