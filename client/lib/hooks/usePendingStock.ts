// lib/hooks/usePendingStock.ts
//
// Stock that daily flock records have logged but inventory hasn't deducted yet
// (it deducts on approval). Served by the flock-records module, so Inventory
// itself still knows nothing about records.
"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { apiClient, type ApiSuccess } from "@/lib/api/client";
import { inventoryKeys } from "@/lib/query-keys";
import type { PendingStockItem } from "@/types/inventory";

export function usePendingStock(farmId: string) {
  return useQuery({
    // Under the inventory prefix, so approving/deleting a record (which
    // refreshes that prefix) refreshes this too.
    queryKey: [...inventoryKeys.all, farmId, "pending-stock"],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccess<PendingStockItem[]>>(
        `/farms/${farmId}/flock-records/pending-stock`,
      );
      return res.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

/** itemId → pending stock, for quick lookup while rendering lists. */
export function usePendingById(farmId: string) {
  const query = usePendingStock(farmId);
  const byId = useMemo(
    () => new Map<string, PendingStockItem>((query.data ?? []).map((p) => [p.itemId, p])),
    [query.data],
  );
  return { byId, isLoading: query.isLoading };
}