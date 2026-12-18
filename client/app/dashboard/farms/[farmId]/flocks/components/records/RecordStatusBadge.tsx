// app/dashboard/farms/[farmId]/flocks/components/records/RecordStatusBadge.tsx
"use client";

import { CheckCircle2, FileEdit, Flag, Send } from "lucide-react";
import { cn } from "@/lib/utils";

export type RecordStatus = "draft" | "submitted" | "approved" | "flagged";

interface Props {
  status: RecordStatus | string;
  className?: string;
  showIcon?: boolean;
}

const CONFIG: Record<
  RecordStatus,
  {
    label: string;
    icon: React.ElementType;
    bg: string;
    text: string;
    border: string;
  }
> = {
  draft: {
    label: "Draft",
    icon: FileEdit,
    bg: "bg-warning-bg/50",
    text: "text-warning",
    border: "border-warning/25",
  },
  submitted: {
    label: "Submitted",
    icon: Send,
    bg: "bg-info-bg/50",
    text: "text-info",
    border: "border-info/25",
  },
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    bg: "bg-success-bg/50",
    text: "text-success",
    border: "border-success/25",
  },
  flagged: {
    label: "Flagged",
    icon: Flag,
    bg: "bg-danger-bg/50",
    text: "text-danger",
    border: "border-danger/25",
  },
};

export function RecordStatusBadge({
  status,
  className,
  showIcon = true,
}: Props) {
  const config = CONFIG[status as RecordStatus] ?? CONFIG.draft;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5",
        "text-[10px] font-bold uppercase tracking-[0.06em]",
        config.bg,
        config.text,
        config.border,
        className,
      )}
    >
      {showIcon && <Icon className="h-2.5 w-2.5" strokeWidth={2.6} />}
      {config.label}
    </span>
  );
}
