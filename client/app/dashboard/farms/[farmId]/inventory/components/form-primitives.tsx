"use client";

import { Label } from "@/components/ui/label";

/** Responsive modal content class — bottom-sheet on mobile, centered on desktop. */
export const responsiveDialogClass = `
  fixed z-50 flex flex-col gap-0 p-0
  inset-x-0 bottom-0 top-auto max-h-[92dvh] w-full translate-x-0 translate-y-0 rounded-t-2xl rounded-b-none
  sm:inset-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:max-h-[85vh]
  sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl
  sm:w-full sm:max-w-2xl lg:max-w-3xl
  overflow-hidden border border-[var(--color-border)] bg-[var(--color-background-elevated)] shadow-lg
`;

/** Wider variant used by purchase (dense, 3-col on desktop). */
export const wideDialogClass = `
  fixed z-50 flex flex-col gap-0 p-0
  inset-x-0 bottom-0 top-auto max-h-[92dvh] w-full translate-x-0 translate-y-0 rounded-t-2xl rounded-b-none
  sm:inset-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:max-h-[85vh]
  sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl
  sm:w-full sm:max-w-3xl lg:max-w-5xl
  overflow-hidden border border-[var(--color-border)] bg-[var(--color-background-elevated)] shadow-lg
`;

/** Compact — void / resolve dialogs. */
export const compactDialogClass = `
  fixed z-50 flex flex-col gap-0 p-0
  inset-x-0 bottom-0 top-auto max-h-[92dvh] w-full translate-x-0 translate-y-0 rounded-t-2xl rounded-b-none
  sm:inset-auto sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:max-h-[85vh]
  sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl
  sm:w-full sm:max-w-md
  overflow-hidden border border-[var(--color-border)] bg-[var(--color-background-elevated)] shadow-lg
`;

/** Scrollable body inside any of the above. */
export const dialogBodyClass =
  "flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-5";

/** Sticky footer, column-reverse on mobile (primary at bottom). */
export const dialogFooterClass = `
  sticky bottom-0 flex flex-col-reverse gap-2
  border-t border-[var(--color-border)] bg-[var(--color-background-elevated)]
  px-4 py-3 sm:flex-row sm:justify-end sm:px-6 sm:py-4
`;

/** Section heading + responsive grid. */
export function FormSection({
  title,
  children,
  columns = 2,
}: {
  title?: string;
  children: React.ReactNode;
  columns?: 1 | 2 | 3;
}) {
  const gridCols =
    columns === 1
      ? "grid-cols-1"
      : columns === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className="space-y-4">
      {title && (
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-foreground-subtle)]">
          {title}
        </h3>
      )}
      <div className={`grid gap-4 ${gridCols}`}>{children}</div>
    </div>
  );
}

/** A labelled field. `span` controls column span on sm/lg. */
export function FormField({
  label,
  children,
  error,
  span = "auto",
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  span?: "auto" | "full" | "2";
}) {
  const spanClass =
    span === "full"
      ? "sm:col-span-2 lg:col-span-3"
      : span === "2"
        ? "sm:col-span-2"
        : "";
  return (
    <div className={`space-y-1.5 ${spanClass}`}>
      <Label className="text-xs font-medium text-[var(--color-foreground-muted)]">
        {label}
      </Label>
      {children}
      {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}
    </div>
  );
}

/** 44px tap target on mobile, 40px on desktop. */
export const touchInputClass = "h-11 sm:h-10";