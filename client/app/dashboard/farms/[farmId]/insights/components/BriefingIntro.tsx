// app/dashboard/insights/components/BriefingIntro.tsx
"use client";

import { X } from "lucide-react";
import { SEVERITY, SEVERITY_ORDER } from "./insight-ui";

interface Props {
  onDismiss: () => void;
}

export function BriefingIntro({ onDismiss }: Props) {
  return (
    <section
      aria-label="About Insights"
      className="relative rounded-lg border border-border bg-background-subtle/70 px-5 py-4"
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss introduction"
        className="absolute right-3 top-3 rounded p-1 text-foreground-subtle transition-colors hover:bg-background-subtle hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>

      <p className="max-w-2xl text-sm leading-relaxed text-foreground">
        AgroSense checks your records every day and lists anything that
        changed — a drop in egg production, a rise in mortality, a missing
        entry. Each finding says what it noticed, why it matters, and where
        to look. You don&apos;t need to open each farm to find it.
      </p>

      <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-foreground-muted">
        {SEVERITY_ORDER.slice(0, 4).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${SEVERITY[s].dot}`}
              aria-hidden
            />
            <span>{SEVERITY[s].label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}