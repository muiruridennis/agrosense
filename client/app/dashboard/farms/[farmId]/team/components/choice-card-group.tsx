"use client";

import { Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface ChoiceOption<T extends string> {
  value: T;
  icon: LucideIcon;
  title: string;
  description: string;
  badge?: string;
}

interface ChoiceCardGroupProps<T extends string> {
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Column layout on mobile, side-by-side on ≥ sm. */
  columns?: 1 | 2;
}

export function ChoiceCardGroup<T extends string>({
  options,
  value,
  onChange,
  columns = 2,
}: ChoiceCardGroupProps<T>) {
  return (
    <div
      className={`grid gap-2 ${
        columns === 2 ? "sm:grid-cols-2" : "grid-cols-1"
      }`}
      role="radiogroup"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const selected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={`
              group relative flex flex-col items-start gap-2 rounded-lg border p-3.5 text-left
              transition-all duration-150
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
              ${
                selected
                  ? "border-primary bg-primary/[0.04] shadow-sm"
                  : "border-border bg-card hover:border-primary/40 hover:bg-primary/[0.02]"
              }
            `}
          >
            {/* Icon + title row */}
            <div className="flex w-full items-center gap-2">
              <div
                className={`
                  flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors
                  ${
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-background-subtle text-foreground-muted group-hover:text-foreground"
                  }
                `}
              >
                <Icon className="size-4" />
              </div>
              <span className="text-sm font-medium text-foreground">
                {option.title}
              </span>
              {selected && (
                <Check
                  className="ml-auto size-4 shrink-0 text-primary-text"
                  aria-label="Selected"
                />
              )}
            </div>

            {/* Description */}
            <p className="text-xs leading-relaxed text-foreground-subtle">
              {option.description}
            </p>

            {/* Recommended badge */}
            {option.badge && (
              <span
                className={`
                  rounded-full px-2 py-0.5 text-[10px] font-medium
                  ${
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-success-bg text-success"
                  }
                `}
              >
                {option.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}