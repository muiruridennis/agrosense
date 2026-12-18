// app/dashboard/components/portfolio/QuickActions.tsx
//
// Common operations, one tap away. Every action is a real link into a route
// from the sidebar (see lib/dashboard/actions.ts).
//
// Farm resolution:
//   - Farm scope, or a user with a single farm: the action links straight in.
//   - Several farms at portfolio scope: the action opens a short farm picker,
//     ordered by what needs attention most. Nothing guesses a farm.
//
// Permissions: finance actions appear only when the API returned money for
// this user. Other actions are shown to everyone; the server remains the gate.

"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PortfolioFarmRow } from "@/types/portfolio";
import { farmPath, QUICK_ACTIONS, type QuickAction } from "@/lib/dashboard/actions";

import { Panel } from "./Panel";

type Target =
  | { mode: "direct"; farmId: string }
  | { mode: "pick"; farms: PortfolioFarmRow[] };

function resolveTarget(
  scopeFarmId: string | null,
  farms: PortfolioFarmRow[],
): Target | null {
  if (scopeFarmId) return { mode: "direct", farmId: scopeFarmId };
  if (farms.length === 1) return { mode: "direct", farmId: farms[0].farmId };
  if (farms.length === 0) return null;

  const ordered = [...farms].sort(
    (a, b) =>
      b.needsActionCount - a.needsActionCount || a.name.localeCompare(b.name),
  );
  return { mode: "pick", farms: ordered };
}

function ActionBody({
  action,
  badge,
}: {
  action: QuickAction;
  badge?: string;
}) {
  const Icon = action.icon;

  return (
    <>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-md",
          action.primary
            ? "bg-primary-foreground/15 text-primary-foreground"
            : "bg-muted text-foreground-muted",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-medium">{action.label}</span>
        <span
          className={cn(
            "block text-xs",
            action.primary ? "truncate" : "line-clamp-2",
            action.primary ? "text-primary-foreground/80" : "text-foreground-muted",
          )}
        >
          {action.hint}
        </span>
      </span>
      {badge && (
        <span className="shrink-0 rounded-full bg-accent-light px-2 py-0.5 text-xs font-medium text-accent-dark">
          {badge}
        </span>
      )}
    </>
  );
}

function tileClass(action: QuickAction): string {
  return cn(
    "flex w-full gap-3 rounded-lg border p-3 transition-colors",
    // Secondary tiles stack icon over text so descriptions get the full tile width.
    action.primary ? "items-center" : "relative flex-col items-start gap-2",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    action.primary
      ? "border-transparent bg-primary text-primary-foreground hover:bg-primary/90"
      : "border-border bg-card text-foreground hover:bg-background-subtle",
  );
}

function ActionTile({
  action,
  target,
  badge,
}: {
  action: QuickAction;
  target: Target;
  badge?: string;
}) {
  if (target.mode === "direct") {
    return (
      <Link href={farmPath(target.farmId, action.path)} className={tileClass(action)}>
        <ActionBody action={action} badge={badge} />
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={tileClass(action)}>
          <ActionBody action={action} badge={badge} />
          <ChevronDown
            className={cn("size-4 shrink-0 opacity-70", !action.primary && "absolute right-3 top-3")}
            aria-hidden
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          {action.label} for which farm?
        </DropdownMenuLabel>
        {target.farms.map((farm) => (
          <DropdownMenuItem key={farm.farmId} asChild>
            <Link href={farmPath(farm.farmId, action.path)} className="flex justify-between gap-3">
              <span className="truncate">{farm.name}</span>
              {farm.needsActionCount > 0 && (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {farm.needsActionCount} need action
                </span>
              )}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function QuickActions({
  scopeFarmId,
  farms,
  canSeeFinance,
  dataGapCount,
}: {
  scopeFarmId: string | null;
  farms: PortfolioFarmRow[];
  canSeeFinance: boolean;
  dataGapCount: number;
}) {
  const target = resolveTarget(scopeFarmId, farms);
  if (!target) return null;

  const actions = QUICK_ACTIONS.filter(
    (action) => !action.needsFinance || canSeeFinance,
  );
  const primary = actions.filter((action) => action.primary);
  const rest = actions.filter((action) => !action.primary);

  return (
    <Panel id="quick-actions" title="Quick actions">
      <div className="space-y-2">
        {primary.map((action) => (
          <ActionTile
            key={action.id}
            action={action}
            target={target}
            badge={
              action.id === "records" && dataGapCount > 0
                ? `${dataGapCount} due`
                : undefined
            }
          />
        ))}
        <div className="grid grid-cols-2 gap-2">
          {rest.map((action) => (
            <ActionTile key={action.id} action={action} target={target} />
          ))}
        </div>
      </div>
    </Panel>
  );
}