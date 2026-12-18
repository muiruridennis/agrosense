"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Props {
  search: string;
  onSearchChange: (v: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export function TabToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  children,
  rightSlot,
}: Props) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--color-foreground-subtle)]" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-10 rounded-md border-accent-light bg-[var(--color-card)] pl-9"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--color-foreground-subtle)] hover:bg-[var(--color-background-subtle)]"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {children}
        {rightSlot}
      </div>
    </div>
  );
}

export function TabEmpty({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-[var(--color-border)] py-12 text-center">
      <p className="text-sm font-medium text-foreground">
        {title}
      </p>
      {hint && (
        <p className="max-w-xs text-xs text-foreground-subtle">
          {hint}
        </p>
      )}
    </div>
  );
}

export function MobileRow({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-3.5">
      {children}
    </div>
  );
}