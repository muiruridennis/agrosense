// app/dashboard/farms/[farmId]/components/FarmPageHeader.tsx
"use client";

import Link from "next/link";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  MapPin,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBirds, formatDateRange } from "./helpers";

interface Props {
  farm: any;
  houseCount: number;
  birdCount: number;
  rangeStart: Date;
  rangeEnd: Date;
}

export function FarmPageHeader({
  farm,
  houseCount,
  birdCount,
  rangeStart,
  rangeEnd,
}: Props) {
  const productionType =
    farm.productionType ?? farm.type ?? "Layer (Egg Production)";

  return (
    <header className="flex flex-col gap-3 border-b border-border bg-background pb-4 lg:flex-row lg:items-center lg:justify-between">
      {/* Left: back + identity */}
      <div className="flex min-w-0 items-start gap-3">
        <Link
          href="/dashboard/farms"
          className="mt-1 inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-foreground-subtle transition-colors hover:text-foreground"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Back to farms
        </Link>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[22px] font-bold tracking-[-0.025em] text-foreground">
              {farm.name}
            </h1>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success/25 bg-success-bg/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Healthy
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-foreground-subtle">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {[farm.region, farm.subRegion, farm.country]
                .filter(Boolean)
                .join(", ") || "—"}
            </span>
            <Sep />
            <span>{productionType}</span>
            <Sep />
            <span className="tabular-nums">
              {houseCount} House{houseCount === 1 ? "" : "s"}
            </span>
            <Sep />
            <span className="tabular-nums">
              {formatBirds(birdCount)} Birds
            </span>
          </div>
        </div>
      </div>

      {/* Right: range + actions + notification + user */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-background-subtle sm:inline-flex"
        >
          {formatDateRange(rangeStart, rangeEnd)}
          <ChevronDown className="h-3.5 w-3.5 text-foreground-subtle" />
        </button>

        <Button asChild size="sm" className="h-9 gap-1.5 text-[12.5px]">
          <Link href={`/dashboard/farms/${farm.id}/records/new`}>
            <Plus className="h-3.5 w-3.5" />
            Record Activity
            <ChevronDown className="h-3 w-3" />
          </Link>
        </Button>

        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground-muted transition-colors hover:bg-background-subtle"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-danger" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background pl-1 pr-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-background-subtle"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-[10px] font-bold text-primary-foreground">
                DM
              </span>
              <span className="hidden sm:inline">Dennis Muiruri</span>
              <ChevronDown className="h-3 w-3 text-foreground-subtle" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Preferences</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function Sep() {
  return <span className="text-foreground-subtle/40">·</span>;
}