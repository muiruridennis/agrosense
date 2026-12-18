// app/dashboard/farms/[farmId]/components/HousesSection.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Home,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface House {
  id: string;
  name: string;
  houseType?: string;
  capacity?: number;
  isActive?: boolean;
}

interface Flock {
  id: string;
  houseId: string;
  name?: string;
  breed?: string;
  type?: string;
  currentCount?: number;
  initialCount?: number;
  status?: string;
  placementDate?: string;
}

interface PerformanceInfo {
  flockId: string;
  performanceScore?: number;
}

interface Props {
  farmId: string;
  houses: House[];
  flocksByHouse: Map<string, Flock[]>;
  flockPerformanceMap: Map<string, PerformanceInfo>;
  onAddFlock: (house: House) => void;
  onAddHouse: () => void;
  onEditHouse: (house: House) => void;
  onDeleteHouse: (house: House) => void;
}

/* ═══════════════════════════════════════════════════════════════
   HOUSES SECTION
   A card-style container with a header and a body, matching the
   surface treatment of the other dashboard cards.
   ═══════════════════════════════════════════════════════════════ */

export function HousesSection({
  farmId,
  houses,
  flocksByHouse,
  flockPerformanceMap,
  onAddFlock,
  onAddHouse,
  onEditHouse,
  onDeleteHouse,
}: Props) {
  const totalFlocks = houses.reduce(
    (sum, h) => sum + (flocksByHouse.get(h.id)?.length ?? 0),
    0,
  );

  const anyEmptyHouse = houses.some(
    (h) => (flocksByHouse.get(h.id)?.length ?? 0) === 0,
  );

  const runningMode = totalFlocks > 0;

  /* ── Header subtitle ──────────────────────────────────── */
  const subtitleParts: string[] = [];
  subtitleParts.push(`${houses.length} house${houses.length === 1 ? "" : "s"}`);
  if (runningMode && totalFlocks > 0) {
    subtitleParts.push(`${totalFlocks} flock${totalFlocks === 1 ? "" : "s"}`);
  }
  if (!runningMode && anyEmptyHouse) {
    subtitleParts.push("no flocks yet");
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      {/* ── Header ────────────────────────────────────────── */}
      <header className="flex items-end justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-[13px] font-bold uppercase tracking-[0.1em] text-foreground">
            Houses
          </h2>
          <p className="mt-0.5 text-[11px] text-foreground-subtle">
            {subtitleParts.join(" · ")}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <Link
            href={`/dashboard/farms/${farmId}/flocks`}
            className="text-[11.5px] font-medium text-primary transition-colors hover:text-accent"
          >
            View all flocks
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddHouse}
            className="h-8 gap-1.5 text-[12px]"
          >
            <Plus className="h-3 w-3" />
            Add house
          </Button>
        </div>
      </header>
      {/* ── Body ──────────────────────────────────────────── */}
      {runningMode ? (
        <RunningTable
          farmId={farmId}
          houses={houses}
          flocksByHouse={flocksByHouse}
          flockPerformanceMap={flockPerformanceMap}
          onAddFlock={onAddFlock}
          onEditHouse={onEditHouse}
          onDeleteHouse={onDeleteHouse}
        />
      ) : (
        <SetupList
          farmId={farmId}
          houses={houses}
          onAddFlock={onAddFlock}
          onEditHouse={onEditHouse}
          onDeleteHouse={onDeleteHouse}
        />
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SETUP LIST — every house is empty. Simple list, not a table.
   ═══════════════════════════════════════════════════════════════ */

function SetupList({
  farmId,
  houses,
  onAddFlock,
  onEditHouse,
  onDeleteHouse,
}: {
  farmId: string;
  houses: House[];
  onAddFlock: (house: House) => void;
  onEditHouse: (house: House) => void;
  onDeleteHouse: (house: House) => void;
}) {
  return (
    <ul className="divide-y divide-border">
      {houses.map((house) => (
        <li
          key={house.id}
          className="flex items-center justify-between gap-4 px-5 py-3.5"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background-subtle text-foreground-subtle">
              <Home className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {house.name}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-foreground-subtle">
                {formatHouseType(house.houseType)} ·{" "}
                {house.capacity?.toLocaleString() ?? "—"} capacity
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              size="sm"
              onClick={() => onAddFlock(house)}
              className="h-8 gap-1 text-[11.5px]"
            >
              <Plus className="h-3 w-3" />
              Add flock
            </Button>
            <HouseActionsMenu
              onEdit={() => onEditHouse(house)}
              onDelete={() => onDeleteHouse(house)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ═══════════════════════════════════════════════════════════════
   RUNNING TABLE — uses shadcn Table primitives.
   ═══════════════════════════════════════════════════════════════ */

function RunningTable({
  farmId,
  houses,
  flocksByHouse,
  flockPerformanceMap,
  onAddFlock,
  onEditHouse,
  onDeleteHouse,
}: {
  farmId: string;
  houses: House[];
  flocksByHouse: Map<string, Flock[]>;
  flockPerformanceMap: Map<string, PerformanceInfo>;
  onAddFlock: (house: House) => void;
  onEditHouse: (house: House) => void;
  onDeleteHouse: (house: House) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="border-b border-border bg-background-subtle/40 hover:bg-background-subtle/40">
          <TableHead className="h-9 px-5 text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
            House
          </TableHead>
          <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
            Flocks
          </TableHead>
          <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
            Birds
          </TableHead>
          <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
            Production
          </TableHead>
          <TableHead className="h-9 px-5 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {houses.map((house) => (
          <HouseRowGroup
            key={house.id}
            farmId={farmId}
            house={house}
            flocks={flocksByHouse.get(house.id) ?? []}
            flockPerformanceMap={flockPerformanceMap}
            onAddFlock={onAddFlock}
            onEditHouse={onEditHouse}
            onDeleteHouse={onDeleteHouse}
          />
        ))}
      </TableBody>
    </Table>
  );
}

function HouseRowGroup({
  farmId,
  house,
  flocks,
  flockPerformanceMap,
  onAddFlock,
  onEditHouse,
  onDeleteHouse,
}: {
  farmId: string;
  house: House;
  flocks: Flock[];
  flockPerformanceMap: Map<string, PerformanceInfo>;
  onAddFlock: (house: House) => void;
  onEditHouse: (house: House) => void;
  onDeleteHouse: (house: House) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasFlocks = flocks.length > 0;
  const canExpand = flocks.length > 1;

  const totalBirds = flocks.reduce((sum, f) => sum + (f.currentCount ?? 0), 0);

  const productionInfo = flocks
    .map((f) => ({
      birds: f.currentCount ?? 0,
      score: flockPerformanceMap.get(f.id)?.performanceScore,
    }))
    .filter((x) => x.score != null);

  const avgProduction =
    productionInfo.length > 0
      ? Math.round(
          productionInfo.reduce((sum, x) => sum + (x.score ?? 0) * x.birds, 0) /
            Math.max(
              productionInfo.reduce((sum, x) => sum + x.birds, 0),
              1,
            ),
        )
      : null;

  const prodTone =
    avgProduction == null
      ? "neutral"
      : avgProduction >= 90
        ? "success"
        : avgProduction >= 75
          ? "warning"
          : "danger";

  return (
    <>
      <TableRow
        className={cn("border-b border-border", canExpand && "cursor-pointer")}
        onClick={() => canExpand && setExpanded((v) => !v)}
      >
        {/* House */}
        <td className="px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={expanded ? "Collapse flocks" : "Expand flocks"}
              onClick={(e) => {
                e.stopPropagation();
                if (canExpand) setExpanded((v) => !v);
              }}
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded",
                canExpand
                  ? "text-foreground-subtle transition-colors hover:bg-background-subtle hover:text-foreground"
                  : "invisible",
              )}
            >
              <ChevronRight
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  expanded && "rotate-90",
                )}
              />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {house.name}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-foreground-subtle">
                {formatHouseType(house.houseType)} ·{" "}
                {house.capacity?.toLocaleString() ?? "—"} cap
              </p>
            </div>
          </div>
        </td>

        {/* Flocks count */}
        <td className="px-3 py-3 text-right">
          <p className="text-[12.5px] font-medium tabular-nums text-foreground">
            {hasFlocks ? flocks.length : "—"}
          </p>
          {!hasFlocks && (
            <p className="mt-0.5 text-[10px] text-warning">empty</p>
          )}
        </td>

        {/* Birds */}
        <td className="px-3 py-3 text-right">
          <p className="text-[12.5px] font-semibold tabular-nums text-foreground">
            {hasFlocks ? totalBirds.toLocaleString() : "—"}
          </p>
        </td>

        {/* Production */}
        <td className="px-3 py-3 text-right">
          {avgProduction != null ? (
            <p
              className={cn(
                "text-[12.5px] font-semibold tabular-nums",
                prodTone === "success" && "text-success",
                prodTone === "warning" && "text-warning",
                prodTone === "danger" && "text-danger",
                prodTone === "neutral" && "text-foreground",
              )}
            >
              {avgProduction}%
            </p>
          ) : (
            <p className="text-[12.5px] text-foreground-subtle">—</p>
          )}
        </td>

        {/* Actions */}
        <td
          className="px-5 py-3 text-right"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => onAddFlock(house)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1",
                "text-[11px] font-semibold text-primary transition-colors",
                "hover:bg-primary/10",
              )}
            >
              <Plus className="h-3 w-3" />
              Add flock
            </button>
            <HouseActionsMenu
              onEdit={() => onEditHouse(house)}
              onDelete={() => onDeleteHouse(house)}
            />
          </div>
        </td>
      </TableRow>

      {expanded &&
        flocks.map((flock) => (
          <FlockSubRow
            key={flock.id}
            farmId={farmId}
            flock={flock}
            performance={flockPerformanceMap.get(flock.id)}
          />
        ))}
    </>
  );
}

function FlockSubRow({
  farmId,
  flock,
  performance,
}: {
  farmId: string;
  flock: Flock;
  performance?: PerformanceInfo;
}) {
  const score = performance?.performanceScore;
  const scoreTone =
    score == null
      ? "neutral"
      : score >= 90
        ? "success"
        : score >= 75
          ? "warning"
          : "danger";

  return (
    <TableRow className="border-b border-border bg-background-subtle/25 hover:bg-background-subtle/50">
      <td className="py-2.5 pl-12 pr-3">
        <Link
          href={`/dashboard/farms/${farmId}/poultry/flocks/${flock.id}`}
          className="group flex items-center gap-2"
        >
          <span className="h-1 w-1 shrink-0 rounded-full bg-foreground-subtle/50" />
          <span className="truncate text-[12px] font-medium text-foreground group-hover:text-primary">
            {flock.name ?? flock.breed ?? "Flock"}
          </span>
          {flock.breed && flock.name && (
            <span className="truncate text-[10px] text-foreground-subtle">
              · {flock.breed}
            </span>
          )}
        </Link>
      </td>
      <td />
      <td className="px-3 py-2.5 text-right">
        <p className="text-[12px] tabular-nums text-foreground-muted">
          {flock.currentCount?.toLocaleString() ?? "—"}
        </p>
      </td>
      <td className="px-3 py-2.5 text-right">
        {score != null ? (
          <p
            className={cn(
              "text-[12px] font-medium tabular-nums",
              scoreTone === "success" && "text-success",
              scoreTone === "warning" && "text-warning",
              scoreTone === "danger" && "text-danger",
              scoreTone === "neutral" && "text-foreground-muted",
            )}
          >
            {score}%
          </p>
        ) : (
          <p className="text-[12px] text-foreground-subtle">—</p>
        )}
      </td>
      <td className="px-5 py-2.5 text-right">
        <Link
          href={`/dashboard/farms/${farmId}/poultry/flocks/${flock.id}`}
          className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-primary hover:text-accent"
        >
          Open
          <ArrowRight className="h-3 w-3" />
        </Link>
      </td>
    </TableRow>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SHARED PARTS
   ═══════════════════════════════════════════════════════════════ */

function HouseActionsMenu({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="House actions"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-md",
            "text-foreground-subtle transition-colors",
            "hover:bg-background-subtle hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            "data-[state=open]:bg-background-subtle data-[state=open]:text-foreground",
          )}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          onClick={onEdit}
          className="flex items-center gap-2 text-xs"
        >
          <Pencil className="h-3 w-3" />
          Edit house
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={onDelete}
          className="flex items-center gap-2 text-xs text-danger focus:text-danger"
        >
          <Trash2 className="h-3 w-3" />
          Delete house
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function formatHouseType(type: string | undefined): string {
  if (!type) return "House";
  return type
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
