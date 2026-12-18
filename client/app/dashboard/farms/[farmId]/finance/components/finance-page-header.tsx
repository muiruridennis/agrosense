"use client";

import type { LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export function FinancePageHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
}: Props) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex items-start gap-4">
        {/* Icon block */}
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-finance/40 text-finance-foreground">
          <Icon className="size-6" />
        </div>

        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
            {subtitle}
          </p>
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 md:shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}