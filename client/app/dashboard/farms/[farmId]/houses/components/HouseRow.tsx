// app/dashboard/farms/[farmId]/poultry/components/HouseRow.tsx
//
// One house, as a horizontal band.
//
// Layout:
//   [ House identity | Occupancy | Actions ]
//   ────────────────────────────────────────
//   [ Active flocks in this house, one sub-row each ]
//
// Visual state:
//   - Active house with capacity left: default border
//   - Active house at capacity: amber accent bar on the left
//   - Empty active house: dashed border (ready state)
//   - Inactive house: muted, no add-flock CTA

"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Home,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import type { PoultryHouse } from "@/types";
import { FlockForm } from "../../flocks/components/FlockForm";

const HOUSE_TYPE_LABEL: Record<string, string> = {
  open_sided: "Open-sided",
  closed: "Controlled environment",
  free_range: "Free range",
};

export function HouseRow({
  house,
  farmId,
  onEdit,
  onDelete,
}: {
  house: PoultryHouse;
  farmId: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [flockFormOpen, setFlockFormOpen] = useState(false);
  const [flocksExpanded, setFlocksExpanded] = useState(true);

  const activeFlocks = (house.flocks ?? []).filter((f) => f.status === "active");
  const totalBirds = activeFlocks.reduce((sum, f) => sum + f.currentCount, 0);
  const capacityPct = house.capacity > 0 ? (totalBirds / house.capacity) * 100 : 0;
  const overCapacity = totalBirds > house.capacity;
  const atCapacity = totalBirds === house.capacity;
  const isEmpty = house.isActive && activeFlocks.length === 0;
  const overFlockLimit = activeFlocks.length > 0;

  return (
    <li>
      <Card
        className={cn(
          "relative overflow-hidden rounded-none border-0 bg-transparent shadow-none",
          // Amber left accent when over capacity
          overCapacity && "before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-warning",
          // Dashed border around the whole row when empty and ready
          isEmpty && "m-3 rounded-lg border border-dashed border-input bg-card",
          // Mute inactive houses
          !house.isActive && "opacity-60",
        )}
      >
        {/* Header band */}
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Identity + occupancy */}
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md",
                house.isActive
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-foreground-subtle",
              )}
            >
              <Home className="size-4" />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-semibold text-foreground">
                  {house.name}
                </h3>
                {!house.isActive && (
                  <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground-subtle">
                    Inactive
                  </span>
                )}
                {overCapacity && (
                  <span className="inline-flex items-center rounded-full bg-warning-bg px-2 py-0.5 text-[11px] font-medium text-warning">
                    Over capacity
                  </span>
                )}
                {isEmpty && (
                  <span className="inline-flex items-center rounded-full border border-input px-2 py-0.5 text-[11px] font-medium text-foreground-muted">
                    Ready for a flock
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-xs text-foreground-muted">
                {HOUSE_TYPE_LABEL[house.houseType] ?? house.houseType} ·{" "}
                {house.capacity.toLocaleString()} bird capacity
              </p>

              {house.notes && (
                <p className="mt-1.5 line-clamp-1 text-xs text-foreground-subtle">
                  {house.notes}
                </p>
              )}
            </div>
          </div>

          {/* Occupancy summary + row actions */}
          <div className="flex shrink-0 items-center gap-3">
            {house.isActive && (
              <div className="text-right">
                <p
                  className={cn(
                    "tabular-nums text-sm font-semibold",
                    overCapacity ? "text-warning" : "text-foreground",
                  )}
                >
                  {totalBirds.toLocaleString()}
                  <span className="text-foreground-muted"> / {house.capacity.toLocaleString()}</span>
                </p>
                <p
                  className={cn(
                    "text-xs",
                    overCapacity ? "text-warning" : "text-foreground-muted",
                  )}
                >
                  {Math.round(capacityPct)}% birds
                </p>
              </div>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${house.name}`}
                  className="size-8"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onEdit}>
                  <Pencil className="mr-2 size-3.5" aria-hidden />
                  Edit house
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={onDelete}
                  className="text-danger focus:bg-danger-bg focus:text-danger"
                >
                  <Trash2 className="mr-2 size-3.5" aria-hidden />
                  Delete house
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Body: flocks */}
        {house.isActive && overFlockLimit && (
          <div className="border-t border-border/60 px-4 py-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setFlocksExpanded((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-muted hover:text-foreground"
                aria-expanded={flocksExpanded}
              >
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform",
                    !flocksExpanded && "-rotate-90",
                  )}
                  aria-hidden
                />
                {activeFlocks.length} active flock{activeFlocks.length === 1 ? "" : "s"}
              </button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setFlockFormOpen(true)}
                className="h-7 text-xs"
              >
                <Plus className="mr-1 size-3" aria-hidden />
                Add flock
              </Button>
            </div>

            {flocksExpanded && (
              <ul className="mt-2 divide-y divide-border/60">
                {activeFlocks.map((flock) => (
                  <li
                    key={flock.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/farms/${farmId}/flocks/${flock.id}`}
                        className="truncate text-sm font-medium text-foreground hover:underline"
                      >
                        {flock.name ?? flock.breed}
                      </Link>
                      <p className="text-xs text-foreground-muted">
                        {flock.currentCount.toLocaleString()} birds ·{" "}
                        <span className="capitalize">{flock.type}</span>
                      </p>
                    </div>
                    <Link
                      href={`/dashboard/farms/${farmId}/flocks/${flock.id}`}
                      className="shrink-0 text-xs font-medium text-primary-text hover:underline"
                    >
                      Open
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Empty body: prompt to add the first flock */}
        {house.isActive && !overFlockLimit && (
          <div className="flex items-center justify-between gap-3 border-t border-border/60 px-4 py-3">
            <p className="text-xs text-foreground-muted">
              This house is empty. Add a flock to start tracking production.
            </p>
            <Button
              variant="default"
              size="sm"
              onClick={() => setFlockFormOpen(true)}
              className="h-7 shrink-0 text-xs"
            >
              <Plus className="mr-1 size-3" aria-hidden />
              Add first flock
            </Button>
          </div>
        )}

        {/* Add-flock dialog */}
        <FlockForm
          farmId={farmId}
          open={flockFormOpen}
          onOpenChange={setFlockFormOpen}
          houseId={house.id}
          houseName={house.name}
          onSuccess={() => {
            setFlockFormOpen(false);
            setFlocksExpanded(true);
          }}
        />
      </Card>
    </li>
  );
}