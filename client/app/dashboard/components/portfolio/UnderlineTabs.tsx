// app/dashboard/components/portfolio/UnderlineTabs.tsx
//
// Light, text-first switch between a few views of the same panel. The active
// option is marked by an underline in the primary colour, not a filled box, so
// it sits quietly beside a chart or a list instead of competing with it.
// Native buttons with aria-pressed: browser-correct focus, Enter and Space.

import { cn } from "@/lib/utils";

export interface TabOption<T extends string> {
  value: T;
  label: string;
  /** Optional count shown after the label. */
  count?: number;
}

export function UnderlineTabs<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  /** Accessible name for the group. */
  label: string;
  value: T;
  options: TabOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex gap-5 border-b border-border", className)}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "-mb-px inline-flex items-center gap-1.5 border-b-2 pb-2.5 text-sm transition-colors",
              "focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-foreground-muted hover:text-foreground",
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span className="numeric text-xs text-foreground-subtle">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}