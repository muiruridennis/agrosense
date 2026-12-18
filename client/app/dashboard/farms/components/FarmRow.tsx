// app/dashboard/farms/components/FarmRow.tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Home,
  MapPin,
  CheckCircle2,
  TriangleAlert,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { EditFarmDialog } from "./EditFarmDialog";
import { DeleteFarmDialog } from "./DeleteFarmDialog";

interface Props {
  data: any;
  isCurrentScope: boolean;
  onEnter: () => void;
}

export function FarmRow({ data, isCurrentScope, onEnter }: Props) {
  const {
    farm,
    birdsActive,
    houseTotal,
    houseOccupied,
    flockActive,
    performanceScore,
    health,
    actionable,
    isActive,
  } = data;

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <div
        className={cn(
          "group grid grid-cols-1 items-center gap-4 px-5 py-4 transition-colors hover:bg-background-subtle/60 lg:grid-cols-12",
          isCurrentScope && "bg-accent-subtle/40",
        )}
      >
        {/* Farm */}
        <div className="flex items-center gap-3 lg:col-span-4">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              isActive ? "bg-flock" : "bg-background-subtle",
            )}
          >
            <Home
              className={cn(
                "h-4 w-4",
                isActive ? "text-flock-foreground" : "text-foreground-subtle",
              )}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold text-foreground">
                {farm.name}
              </p>
              {isCurrentScope && (
                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-medium text-primary">
                  Viewing
                </span>
              )}
              {!isActive && (
                <span className="rounded bg-background-subtle px-1.5 py-0.5 text-[9px] font-medium text-foreground-subtle">
                  Empty
                </span>
              )}
            </div>
            {farm.location && (
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-foreground-muted">
                <MapPin className="h-2.5 w-2.5" />
                {farm.location}
              </p>
            )}
          </div>
        </div>

        {/* Houses */}
        <div className="lg:col-span-2">
          <p className="text-sm font-medium text-foreground">
            {houseOccupied}/{houseTotal}
          </p>
          <p className="text-[10px] text-foreground-subtle">occupied</p>
        </div>

        {/* Birds */}
        <div className="lg:col-span-2">
          <p className="text-sm font-medium text-foreground">
            {birdsActive.toLocaleString()}
          </p>
          <p className="text-[10px] text-foreground-subtle">
            {flockActive} flock{flockActive === 1 ? "" : "s"}
          </p>
        </div>

        {/* Performance */}
        <div className="lg:col-span-2">
          <p className="text-sm font-medium text-foreground">
            {performanceScore != null ? `${performanceScore}%` : "—"}
          </p>
          <p className="text-[10px] text-foreground-subtle capitalize">
            {health}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-2 lg:col-span-2 lg:justify-end">
          {actionable > 0 ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-warning">
              <TriangleAlert className="h-3 w-3" />
              {actionable}
            </span>
          ) : isActive ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
          ) : null}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-md text-foreground-subtle transition-colors hover:bg-background-subtle hover:text-foreground"
                aria-label="Farm actions"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem
                onClick={() => setEditOpen(true)}
                className="flex items-center gap-2 text-xs"
              >
                <Pencil className="h-3 w-3" />
                Edit farm
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteOpen(true)}
                className="flex items-center gap-2 text-xs text-danger focus:text-danger"
              >
                <Trash2 className="h-3 w-3" />
                Delete farm
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            href={`/dashboard/farms/${farm.id}`}
            onClick={onEnter}
            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
          >
            Enter
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      <EditFarmDialog
        farm={farm}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <DeleteFarmDialog
        farm={farm}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}