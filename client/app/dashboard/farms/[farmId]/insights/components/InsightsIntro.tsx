// app/dashboard/insights/components/InsightsIntro.tsx
"use client";

import { X } from "lucide-react";
import { SEVERITY, SEVERITY_ORDER } from "./insight-ui";

export function InsightsIntro({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section
      aria-label="About insights"
      className="relative rounded-lg border border-border bg-background-subtle/60 px-5 py-4"
    >
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss introduction"
        className="absolute right-3 top-3 rounded p-1 text-foreground-subtle hover:bg-background-subtle hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <p className="max-w-xl text-sm leading-relaxed text-foreground-muted">
        AgroSense watches your records for meaningful changes and ranks them by
        urgency. Open a farm to see what it found, why it matters, and what to
        check.
      </p>

      <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-foreground-subtle">
        {SEVERITY_ORDER.slice(0, 4).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${SEVERITY[s].dot}`}
              aria-hidden
            />
            {SEVERITY[s].label}
          </li>
        ))}
      </ul>
    </section>
  );
}
