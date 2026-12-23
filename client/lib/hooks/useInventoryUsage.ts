// lib/hooks/useInventoryUsage.ts
//
// Farm-wide usage: a page of rows plus totals over ALL matching rows (the list
// endpoint is capped at 200 per request and returns no totals), and a full
// export that walks the pages.
"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { apiClient, type ApiSuccess } from "@/lib/api/client";
import { API_PAGE_LIMIT } from "@/lib/inventory/usage";
import { inventoryKeys } from "@/lib/query-keys";
import type { ConsumptionSummary, StockConsumption } from "@/types/inventory";

export interface UsageQuery {
  from: string;
  to: string;
  flockId?: string;
  itemId?: string;
  source?: string;
}

// Keys sit under …/consumption so recording or voiding usage refreshes them.
const base = (farmId: string) => [...inventoryKeys.all, farmId, "consumption"] as const;

export function useUsageSummary(farmId: string, query: UsageQuery) {
  return useQuery({
    queryKey: [...base(farmId), "summary", query],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccess<ConsumptionSummary>>(
        `/farms/${farmId}/inventory/consumption/summary`,
        { ...query },
      );
      return res.data;
    },
    enabled: !!farmId,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export function useUsageList(
  farmId: string,
  query: UsageQuery,
  paging: { page: number; size: number; includeVoided: boolean },
) {
  return useQuery({
    queryKey: [...base(farmId), "usage", query, paging],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccess<StockConsumption[]>>(
        `/farms/${farmId}/inventory/consumption`,
        {
          ...query,
          limit: paging.size,
          offset: (paging.page - 1) * paging.size,
          includeVoided: paging.includeVoided ? undefined : "false",
        },
      );
      return res.data ?? [];
    },
    enabled: !!farmId,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

/** Every matching row, fetched page by page, for the CSV download. */
export async function fetchAllUsage(
  farmId: string,
  query: UsageQuery,
  includeVoided: boolean,
  maxRows = 5000,
): Promise<{ rows: StockConsumption[]; truncated: boolean }> {
  const rows: StockConsumption[] = [];
  for (let offset = 0; offset < maxRows; offset += API_PAGE_LIMIT) {
    const res = await apiClient.get<ApiSuccess<StockConsumption[]>>(
      `/farms/${farmId}/inventory/consumption`,
      {
        ...query,
        limit: API_PAGE_LIMIT,
        offset,
        includeVoided: includeVoided ? undefined : "false",
      },
    );
    const page = res.data ?? [];
    rows.push(...page);
    if (page.length < API_PAGE_LIMIT) return { rows, truncated: false };
  }
  return { rows, truncated: true };
}