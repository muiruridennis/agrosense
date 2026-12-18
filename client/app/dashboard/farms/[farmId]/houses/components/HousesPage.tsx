// app/dashboard/farms/[farmId]/poultry/components/HousesPage.tsx
//
// The Houses page body.
//
// Header (title + stat line + New house) → card grid → dialogs.
// The "Add flock" action lives inside each HouseCard, not here, so a farm
// manager can act on any house without leaving the page.

"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { usePoultryHouses } from "@/lib/hooks/usePoultry";
import type { PoultryHouse } from "@/types";

import { HouseCard } from "./HouseCard";
// import { DeleteHouseDialog } from "./DeleteHouseDialog";
import { HousesEmptyState } from "./HousesEmptyState";
import { HousesErrorState } from "./HousesErrorState";
import { HousePerformanceTable } from "../../components/HousePerformanceTable";
import { DeleteHouseDialog } from "./DeleteHouseDialog";
import { HouseForm } from "./HouseForm";

export function HousesPage({ farmId }: { farmId: string }) {
  const { data: houses, isLoading, isError, refetch } = usePoultryHouses(farmId);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingHouse, setEditingHouse] = useState<PoultryHouse | null>(null);
  const [deletingHouse, setDeletingHouse] = useState<PoultryHouse | null>(null);

  if (isLoading) return <HousesSkeleton />;
  if (isError) return <HousesErrorState onRetry={() => refetch()} />;

  const list = houses ?? [];
  const active = list.filter((h) => h.isActive);
  const inactive = list.filter((h) => !h.isActive);
  const totalBirds = active.reduce(
    (sum, h) =>
      sum +
      (h.flocks ?? [])
        .filter((f) => f.status === "active")
        .reduce((s, f) => s + f.currentCount, 0),
    0,
  );
  const totalCapacity = active.reduce((sum, h) => sum + h.capacity, 0);
  const activeFlocks = active.reduce(
    (sum, h) => sum + (h.flocks ?? []).filter((f) => f.status === "active").length,
    0,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Houses
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            {list.length === 0
              ? "No houses on this farm yet."
              : `${active.length} active${inactive.length > 0 ? ` · ${inactive.length} inactive` : ""} · ${totalBirds.toLocaleString()} of ${totalCapacity.toLocaleString()} birds · ${activeFlocks} active flock${activeFlocks === 1 ? "" : "s"}`}
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="shrink-0">
          <Plus className="mr-1.5 size-4" aria-hidden />
          New house
        </Button>
      </header>

      {list.length === 0 ? (
        <HousesEmptyState onCreate={() => setCreateOpen(true)} />
      ) : (
        <ul className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {list.map((house) => (
            <HouseCard
              key={house.id}
              house={house}
              farmId={farmId}
              onEdit={() => setEditingHouse(house)}
              onDelete={() => setDeletingHouse(house)}
            />
          ))}
        </ul>
      )}

      <HousePerformanceTable
        open={createOpen}
        onOpenChange={setCreateOpen}
        farmId={farmId}
        onSuccess={() => {
          setCreateOpen(false);
          refetch();
        }}
      />

      {editingHouse && (
        <HouseForm
          open
          onOpenChange={(open) => {
            if (!open) setEditingHouse(null);
          }}
          farmId={farmId}
          editingHouse={editingHouse}
          onSuccess={() => {
            setEditingHouse(null);
            refetch();
          }}
        />
      )}

      {deletingHouse && (
        <DeleteHouseDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeletingHouse(null);
          }}
          house={deletingHouse}
          onSuccess={() => {
            setDeletingHouse(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}

function HousesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-5">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-2 h-4 w-72" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[340px] w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}