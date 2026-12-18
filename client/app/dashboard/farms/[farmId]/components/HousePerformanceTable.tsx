// app/dashboard/farms/[farmId]/components/HousePerformanceTable.tsx
"use client";

import Link from "next/link";
import { Home } from "lucide-react";
import { cn } from "@/lib/utils";
import { TONE_TEXT, type Tone } from "./helpers";

interface Row {
  id: string;
  flockId?: string;
  name: string;
  birds: number;
  production: number; // %
  mortality: number; // %
  tone: Tone;
  statusLabel: string;
}

interface Props {
  farmId: string;
  rows: Row[];
}

export function HousePerformanceTable({ farmId, rows }: Props) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <h3 className="text-[12.5px] font-bold tracking-[-0.01em] text-foreground">
          House Performance
        </h3>
        <Link
          href={`/dashboard/farms/${farmId}/houses`}
          className="text-[11px] font-medium text-primary hover:text-accent"
        >
          View all
        </Link>
      </div>

      <div className="flex-1 overflow-hidden">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-background-subtle/40">
              <Th className="w-[34%]">House</Th>
              <Th className="w-[16%] text-right">Birds</Th>
              <Th className="w-[18%] text-right">Production</Th>
              <Th className="w-[16%] text-right">Mortality</Th>
              <Th className="w-[16%] text-right">Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows?.map((r) => (
              <tr key={r.id} className="hover:bg-background-subtle/50">
                <td className="px-3 py-2.5">
                  <Link
                    href={`/dashboard/farms/${farmId}/houses/${r.flockId}`}
                    className="flex items-center gap-2"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-info-bg/70 text-info">
                      <Home className="h-3 w-3" strokeWidth={2.4} />
                    </span>
                    <span className="truncate text-[12px] font-semibold text-foreground">
                      {r.name}
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-2.5 text-right text-[12px] tabular-nums text-foreground-muted">
                  {r.birds.toLocaleString()}
                </td>
                <td className="px-3 py-2.5 text-right text-[12px] font-semibold tabular-nums text-foreground">
                  {r.production.toFixed(0)}%
                </td>
                <td className="px-3 py-2.5 text-right text-[12px] tabular-nums text-foreground-muted">
                  {r.mortality.toFixed(1)}%
                </td>
                <td className="px-3 py-2.5 text-right">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold",
                      r.tone === "success" &&
                        "bg-success-bg/60 text-success",
                      r.tone === "warning" &&
                        "bg-warning-bg/60 text-warning",
                      r.tone === "danger" && "bg-danger-bg/60 text-danger",
                      r.tone === "neutral" &&
                        "bg-background-subtle text-foreground-muted",
                    )}
                  >
                    {r.statusLabel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Th({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "px-3 py-2 text-[9.5px] font-bold uppercase tracking-[0.1em] text-foreground-subtle",
        className,
      )}
    >
      {children}
    </th>
  );
}