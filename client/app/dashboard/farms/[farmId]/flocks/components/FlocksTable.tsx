// app/dashboard/farms/[farmId]/flocks/components/FlocksTable.tsx
"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, ChevronRight } from "lucide-react";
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

interface Flock {
  id: string;
  name?: string;
  breed?: string;
  type?: string;
  status?: string;
  houseId?: string;
  currentCount?: number;
  initialCount?: number;
  placementDate?: string;
  ageAtPlacementWeeks?: number;
  productionStartWeek?: number;
}

interface PerformanceInfo {
  flockId: string;
  performanceScore?: number;
  productionRatePct?: number;
  mortalityRatePct?: number;
  avgBodyWeightKg?: number;
  feedConversionRatio?: number;
}

interface Props {
  farmId: string;
  flocks: Flock[];
  houseNameById: Map<string, string>;
  flockPerformanceMap: Map<string, PerformanceInfo>;
}

/* ═══════════════════════════════════════════════════════════════
   TABLE
   ═══════════════════════════════════════════════════════════════ */

export function FlocksTable({
  farmId,
  flocks,
  houseNameById,
  flockPerformanceMap,
}: Props) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="border-b border-border bg-background-subtle/40 hover:bg-background-subtle/40">
            <TableHead className="h-9 px-5 text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
              Flock
            </TableHead>
            <TableHead className="h-9 px-3 text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
              House
            </TableHead>
            <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
              Age
            </TableHead>
            <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
              Birds
            </TableHead>
            <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
              Key performance
            </TableHead>
            <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
              Mortality
            </TableHead>
            <TableHead className="h-9 px-3 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-foreground-subtle">
              Status
            </TableHead>
            <TableHead
              className="h-9 px-5 text-right"
              aria-label="Open"
            />
          </TableRow>
        </TableHeader>
        <TableBody>
          {flocks.map((flock) => (
            <FlockRow
              key={flock.id}
              farmId={farmId}
              flock={flock}
              houseName={houseNameById.get(flock.houseId ?? "") ?? "—"}
              performance={flockPerformanceMap.get(flock.id)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ROW
   ═══════════════════════════════════════════════════════════════ */

function FlockRow({
  farmId,
  flock,
  houseName,
  performance,
}: {
  farmId: string;
  flock: Flock;
  houseName: string;
  performance?: PerformanceInfo;
}) {
  const age = computeAge(flock);
  const isActive = flock.status === "active";
  const isClosed = flock.status === "closed";

  const keyPerf = getKeyPerformance(flock, performance);
  const mortality = performance?.mortalityRatePct ?? null;
  const mortalityTone =
    mortality == null
      ? "neutral"
      : mortality > 3
        ? "danger"
        : mortality > 2
          ? "warning"
          : "success";

  const hasAlert = mortality != null && mortality > 2;

  return (
    <TableRow className="border-b border-border transition-colors hover:bg-background-subtle/40">
      {/* Flock */}
      <td className="px-5 py-3">
        <Link
          href={`/dashboard/farms/${farmId}/flocks/${flock.id}`}
          className="block min-w-0"
        >
          <div className="flex items-center gap-2">
            <p className="truncate text-[13px] font-semibold text-foreground hover:text-primary">
              {flock.name ?? flock.breed ?? "Flock"}
            </p>
            <FlockTypeBadge type={flock.type} />
          </div>
          {flock.breed && flock.name && (
            <p className="mt-0.5 truncate text-[11px] text-foreground-subtle">
              {flock.breed}
            </p>
          )}
        </Link>
      </td>

      {/* House */}
      <td className="px-3 py-3">
        <p className="truncate text-[12.5px] text-foreground-muted">
          {houseName}
        </p>
      </td>

      {/* Age */}
      <td className="px-3 py-3 text-right">
        <p className="text-[12.5px] font-medium tabular-nums text-foreground">
          {age ?? "—"}
        </p>
      </td>

      {/* Birds */}
      <td className="px-3 py-3 text-right">
        <p className="text-[12.5px] font-semibold tabular-nums text-foreground">
          {flock.currentCount?.toLocaleString() ?? "—"}
        </p>
      </td>

      {/* Key performance */}
      <td className="px-3 py-3 text-right">
        {keyPerf ? (
          <div>
            <p
              className={cn(
                "text-[12.5px] font-semibold tabular-nums",
                keyPerf.tone === "success" && "text-success",
                keyPerf.tone === "warning" && "text-warning",
                keyPerf.tone === "danger" && "text-danger",
                keyPerf.tone === "neutral" && "text-foreground",
              )}
            >
              {keyPerf.value}
            </p>
            <p className="mt-0.5 text-[10px] text-foreground-subtle">
              {keyPerf.label}
            </p>
          </div>
        ) : (
          <p className="text-[12.5px] text-foreground-subtle">—</p>
        )}
      </td>

      {/* Mortality */}
      <td className="px-3 py-3 text-right">
        {mortality != null ? (
          <p
            className={cn(
              "text-[12.5px] font-medium tabular-nums",
              mortalityTone === "success" && "text-success",
              mortalityTone === "warning" && "text-warning",
              mortalityTone === "danger" && "text-danger",
              mortalityTone === "neutral" && "text-foreground-muted",
            )}
          >
            {mortality.toFixed(1)}%
          </p>
        ) : (
          <p className="text-[12.5px] text-foreground-subtle">—</p>
        )}
      </td>

      {/* Status */}
      <td className="px-3 py-3 text-right">
        <div className="inline-flex items-center gap-1.5">
          {hasAlert && (
            <AlertTriangle
              className="h-3 w-3 text-warning"
              aria-label="Has warnings"
            />
          )}
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]",
              isActive && "bg-success-bg/60 text-success",
              isClosed && "bg-background-subtle text-foreground-subtle",
              !isActive && !isClosed && "bg-background-subtle text-foreground-muted",
            )}
          >
            {flock.status ?? "unknown"}
          </span>
        </div>
      </td>

      {/* Open */}
      <td className="px-5 py-3 text-right">
        <Link
          href={`/dashboard/farms/${farmId}/flocks/${flock.id}`}
          className="group inline-flex items-center gap-1 text-[11px] font-semibold text-primary transition-colors hover:text-accent"
        >
          Open
          <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </td>
    </TableRow>
  );
}

/* ═══════════════════════════════════════════════════════════════
   KEY PERFORMANCE
   Adapts to flock type. This is the whole point of the column.
   ═══════════════════════════════════════════════════════════════ */

interface KeyPerf {
  value: string;
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
}

function getKeyPerformance(
  flock: Flock,
  performance?: PerformanceInfo,
): KeyPerf | null {
  const type = (flock.type ?? "").toLowerCase();

  // Layers: production rate
  if (type === "layers") {
    const rate = performance?.productionRatePct;
    if (rate == null) return null;
    const tone =
      rate >= 90 ? "success" : rate >= 75 ? "warning" : "danger";
    return {
      value: `${rate.toFixed(0)}%`,
      label: "production",
      tone,
    };
  }

  // Broilers: weight (or FCR as fallback)
  if (type === "broilers") {
    const weight = performance?.avgBodyWeightKg;
    if (weight != null) {
      return {
        value: `${weight.toFixed(2)} kg`,
        label: "avg weight",
        tone: "neutral",
      };
    }
    const fcr = performance?.feedConversionRatio;
    if (fcr != null) {
      const tone = fcr <= 1.7 ? "success" : fcr <= 2.0 ? "warning" : "danger";
      return {
        value: fcr.toFixed(2),
        label: "FCR",
        tone,
      };
    }
    return null;
  }

  // Kienyeji / unknown: use performance score if present
  const score = performance?.performanceScore;
  if (score == null) return null;
  const tone = score >= 90 ? "success" : score >= 75 ? "warning" : "danger";
  return {
    value: `${score}%`,
    label: "performance",
    tone,
  };
}

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

function computeAge(flock: Flock): string | null {
  if (!flock.placementDate) return null;

  const placed = new Date(flock.placementDate).getTime();
  const ageAtPlacementMs = (flock.ageAtPlacementWeeks ?? 0) * 7 * 86_400_000;
  const daysSincePlaced = Math.floor(
    (Date.now() - placed) / 86_400_000,
  );
  const ageDays =
    Math.floor(ageAtPlacementMs / 86_400_000) + daysSincePlaced;

  if (ageDays < 0) return null;

  // Layers read better in weeks once past week 4.
  if ((flock.type ?? "").toLowerCase() === "layers" && ageDays >= 28) {
    return `Wk ${Math.floor(ageDays / 7)}`;
  }
  return `Day ${ageDays}`;
}

function FlockTypeBadge({ type }: { type?: string }) {
  const t = (type ?? "").toLowerCase();
  if (!t) return null;
  const tone =
    t === "layers"
      ? "bg-production/70 text-production-foreground"
      : t === "broilers"
        ? "bg-finance/70 text-finance-foreground"
        : "bg-background-subtle text-foreground-subtle";
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]",
        tone,
      )}
    >
      {t}
    </span>
  );
}