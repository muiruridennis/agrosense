// …/dispatch/components/dispatch-kpis.tsx
"use client";

import { cn } from "@/lib/utils";
import { DispatchStatus, type DispatchView } from "@/types/dispatch";
import { matchesStatus, type StatusFilter } from "@/lib/dispatch/list";

interface Props {
  dispatches: DispatchView[];
  onSelect: (status: StatusFilter) => void;
}

export function DispatchKpis({ dispatches, onSelect }: Props) {
  const count = (status: StatusFilter) => dispatches.filter((d) => matchesStatus(d, status)).length;
  const disputed = count("disputed");
  const steps: Array<{ label: string; count: number; hint: string; status: StatusFilter; urgent?: boolean }> = [
    { label: "Drafts", count: count(DispatchStatus.DRAFT), hint: "Still editable", status: DispatchStatus.DRAFT },
    { label: "Needs authorization", count: count("needs_auth"), hint: "Waiting on a manager", status: "needs_auth", urgent: true },
    { label: "Ready to release", count: count("to_release"), hint: "Stock leaves on release", status: "to_release" },
    { label: "Awaiting receipt", count: count("awaiting_receipt"), hint: "Sent, not yet confirmed", status: "awaiting_receipt", urgent: true },
  ];

  return (
    <div className="space-y-2">
    {disputed > 0 && (
      <button type="button" onClick={() => onSelect("disputed")} className="w-full rounded-lg bg-danger-bg p-3 text-left text-sm font-medium text-danger">
        {disputed} disputed deliver{disputed === 1 ? "y" : "ies"}. See {disputed === 1 ? "it" : "them"}.
      </button>
    )}
    <ol aria-label="Dispatch progress" className="theme-dark grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border lg:grid-cols-4">
      {steps.map((step, i) => (
        <li key={step.label} className="bg-card text-foreground">
          <button type="button" disabled={!step.count} onClick={() => onSelect(step.status)} className="h-full w-full p-4 text-left enabled:hover:bg-background-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:p-5">
            <span className="block text-caption text-foreground-subtle">Step {i + 1}</span>
            <span className="block text-sm font-medium">{step.label}</span>
            <span className={cn("mt-3 block text-4xl font-semibold tabular-nums", !step.count ? "text-foreground-subtle" : step.urgent && "text-signal")}>
              {step.count}
            </span>
            <span className="mt-1 block text-caption text-foreground-muted">{step.hint}</span>
          </button>
        </li>
      ))}
    </ol>
    </div>
  );
}