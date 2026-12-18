// app/dashboard/farms/[farmId]/poultry/components/HouseCard.tsx
//
// One house as a card.
//
// Five zones: identity → occupancy inset → occupants → actions.
// The primary action on every active house is "Add flock". Always visible.
// Inactive houses show "Reactivate" and a menu for edit/delete; no add-flock.

"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Home,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  RotateCcw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import type { PoultryHouse } from "@/types";
import { OccupancyBlock } from "./OccupancyBlock";
import { FlockList } from "./FlockList";
import { FlockForm } from "../../flocks/components/FlockForm";

const HOUSE_TYPE_LABEL: Record<string, string> = {
  open_sided: "Open-sided",
  closed: "Controlled environment",
  free_range: "Free range",
};

export function HouseCard({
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
  const [addFlockOpen, setAddFlockOpen] = useState(false);

  const activeFlocks = (house.flocks ?? []).filter((f) => f.status === "active");
  const totalBirds = activeFlocks.reduce((sum, f) => sum + f.currentCount, 0);
  const overCapacity = totalBirds > house.capacity;
  const houseHref = `/dashboard/farms/${farmId}/houses/${house.id}`;

  return (
    <li>
      <article
        className={cn(
          "flex h-full flex-col rounded-xl border bg-card shadow-xs",
          house.isActive
            ? overCapacity
              ? "border-warning/40"
              : "border-border"
            : "border-border bg-muted/30 opacity-80",
        )}
      >
        {/* ── Zone 1: Identity ─────────────────────────────── */}
        <div className="flex items-start justify-between gap-3 p-5 pb-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-md",
                  house.isActive
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-foreground-subtle",
                )}
              >
                <Home className="size-4" />
              </span>
              <h2 className="truncate text-lg font-semibold text-foreground">
                {house.name}
              </h2>
            </div>
            <p className="mt-1.5 text-sm text-foreground-muted">
              {HOUSE_TYPE_LABEL[house.houseType] ?? house.houseType} ·{" "}
              {house.capacity.toLocaleString()} bird capacity
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!house.isActive && (
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground-muted">
                Inactive
              </span>
            )}
            {house.isActive && overCapacity && (
              <span className="rounded-full bg-warning-bg px-2 py-0.5 text-[11px] font-medium text-warning">
                Over capacity
              </span>
            )}
            {!house.isActive && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Actions for ${house.name}`}
                    className="size-7"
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
            )}
          </div>
        </div>

        {/* ── Zone 2: Occupancy ────────────────────────────── */}
        <div className="px-5">
          <OccupancyBlock
            currentBirds={totalBirds}
            capacity={house.capacity}
            inactive={!house.isActive}
          />
        </div>

        {/* ── Zone 3: Occupants ────────────────────────────── */}
        <div className="flex-1 px-5 pt-5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-subtle">
            Occupants
          </p>
          {house.isActive ? (
            <FlockList flocks={activeFlocks} farmId={farmId} />
          ) : (
            <p className="text-sm text-foreground-muted">
              This house is inactive. Reactivate it before adding birds.
            </p>
          )}
        </div>

        {/* ── Zone 4: Actions ──────────────────────────────── */}
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 p-5 pt-4">
          {house.isActive ? (
            <>
              <Button asChild variant="outline" className="w-full">
                <Link href={houseHref}>Open house</Link>
              </Button>
              <Button
                onClick={() => setAddFlockOpen(true)}
                className="w-full"
              >
                <Plus className="mr-1.5 size-4" aria-hidden />
                {activeFlocks.length === 0 ? "Add first flock" : "Add flock"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" className="w-full" disabled>
                <RotateCcw className="mr-1.5 size-4" aria-hidden />
                Reactivate
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={onEdit}
              >
                <Pencil className="mr-1.5 size-4" aria-hidden />
                Edit
              </Button>
            </>
          )}
        </div>

        {/* Add-flock dialog */}
        <FlockForm
          farmId={farmId}
          houseId={house.id}
          houseName={house.name}
          open={addFlockOpen}
          onOpenChange={setAddFlockOpen}
          onSuccess={() => setAddFlockOpen(false)}
        />
      </article>
    </li>
  );
}