"use client";

import {
  FileText,
  Stethoscope,
  ArrowRightLeft,
  Layers,
  Link2,
  CheckCircle2,
  ListTodo,
  Pencil,
  Pill,
  XCircle,
  Lock,
  Unlock,
} from "lucide-react";
import type { IncidentEvent } from "@/types/health";

const EVENT_CONFIG: Record<
  IncidentEvent["type"],
  { icon: typeof FileText; color: string; bg: string; label: string }
> = {
  opened: {
    icon: CheckCircle2,
    color: "text-emerald-600",
    bg: "bg-emerald-100",
    label: "Opened",
  },
  note: {
    icon: FileText,
    color: "text-slate-600",
    bg: "bg-slate-100",
    label: "Note",
  },
  vet_contacted: {
    icon: Stethoscope,
    color: "text-blue-600",
    bg: "bg-blue-100",
    label: "Vet contacted",
  },
  status_changed: {
    icon: ArrowRightLeft,
    color: "text-purple-600",
    bg: "bg-purple-100",
    label: "Status changed",
  },
  scope_added: {
    icon: Layers,
    color: "text-indigo-600",
    bg: "bg-indigo-100",
    label: "Flock added",
  },
  alert_linked: {
    icon: Link2,
    color: "text-amber-600",
    bg: "bg-amber-100",
    label: "Alert linked",
  },
  diagnosis_recorded: {
    icon: Stethoscope,
    color: "text-emerald-600",
    bg: "bg-emerald-100",
    label: "Diagnosis",
  },
  task_created: {
    icon: ListTodo,
    color: "text-slate-600",
    bg: "bg-slate-100",
    label: "Task created",
  },
  task_updated: {
    icon: Pencil,
    color: "text-slate-600",
    bg: "bg-slate-100",
    label: "Task updated",
  },
  treatment_started: {
    icon: Pill,
    color: "text-purple-600",
    bg: "bg-purple-100",
    label: "Treatment started",
  },
  treatment_ended: {
    icon: Pill,
    color: "text-slate-600",
    bg: "bg-slate-100",
    label: "Treatment ended",
  },
  closed: {
    icon: Lock,
    color: "text-slate-600",
    bg: "bg-slate-100",
    label: "Closed",
  },
  reopened: {
    icon: Unlock,
    color: "text-amber-600",
    bg: "bg-amber-100",
    label: "Reopened",
  },
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface TimelineTabProps {
  events: IncidentEvent[];
}

export function TimelineTab({ events }: TimelineTabProps) {
  if (events.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No events yet.
      </p>
    );
  }

  // Sort by creation time ascending (oldest first — reads as a story)
  const sorted = [...events].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  return (
    <div className="relative space-y-0">
      {sorted.map((event, i) => {
        const config = EVENT_CONFIG[event.type] ?? EVENT_CONFIG.note;
        const Icon = config.icon;
        const isLast = i === sorted.length - 1;
        const isSystem = event.actorId === null;

        return (
          <div key={event.id} className="relative flex gap-3 pb-5">
            {/* Connector line */}
            {!isLast && (
              <div className="absolute left-4 top-8 h-full w-px bg-border" />
            )}

            {/* Icon circle */}
            <div
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${config.bg}`}
            >
              <Icon className={`h-3.5 w-3.5 ${config.color}`} />
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {config.label}
                </span>
                <span className="text-xs text-muted-foreground">
                  · {formatDateTime(event.createdAt)}
                </span>
              </div>
              {event.message && (
                <p className="mt-1 text-sm leading-relaxed">{event.message}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {isSystem ? "System" : event.actorName}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}