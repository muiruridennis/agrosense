// lib/hooks/scoped/useRecentActivity.ts
"use client";

import { useQueries } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { flockKeys } from "@/lib/query-keys";
import type { FlockRecord } from "@/app/dashboard/farms/[farmId]/lib/types";

const MAX_FLOCKS = 10;
const RECORDS_PER_FLOCK = 20;

export interface ActivityEntry {
  id: string;
  flockId: string;
  flockName: string;
  recordType: string;
  title: string;
  description: string | null;
  createdAt: string;
  recordedBy: string | null;
}

/**
 * Aggregate recent records across all flocks of a farm.
 *
 * Fanned out as N parallel queries (one per flock) because the
 * backend doesn't yet expose a farm-level activity endpoint.
 * Capped at MAX_FLOCKS to avoid runaway request counts.
 *
 * Merged client-side and sorted by createdAt descending, then
 * sliced to the top 20 entries.
 */
export function useRecentActivity(
  farmId: string,
  flocks: Array<{ id: string; name: string | null }>,
): {
  entries: ActivityEntry[];
  isLoading: boolean;
  isTruncated: boolean;
} {
  const capped = flocks.slice(0, MAX_FLOCKS);
  const isTruncated = flocks.length > MAX_FLOCKS;

  const queries = useQueries({
    queries: capped.map((flock) => ({
      queryKey: [...flockKeys.records(flock.id), "recent", RECORDS_PER_FLOCK],
      queryFn: async () => {
        const envelope = await apiClient.get<{
          records: FlockRecord[];
          total: number;
        }>(`/farms/${farmId}/poultry/flocks/${flock.id}/records`, {
          limit: RECORDS_PER_FLOCK,
        });
        return envelope.data?.records ?? [];
      },
      enabled: !!farmId && !!flock.id,
      staleTime: 2 * 60 * 1000,
    })),
  });

  const entries: ActivityEntry[] = [];
  let isLoading = false;

  capped.forEach((flock, i) => {
    const q = queries[i];
    if (q.isLoading) isLoading = true;
    if (!q.data) return;

    const flockName = flock.name || `Flock ${flock.id.slice(0, 6)}`;

    for (const record of q.data) {
      entries.push({
        id: record.id,
        flockId: flock.id,
        flockName,
        recordType: record.recordType ?? "record",
        title: buildTitle(record),
        description: buildDescription(record),
        createdAt: record.createdAt ?? record.recordDate ?? "",
        recordedBy: record.recordedBy ?? null,
      });
    }
  });

  entries.sort((a, b) => {
    const ta = new Date(a.createdAt).getTime();
    const tb = new Date(b.createdAt).getTime();
    return tb - ta;
  });

  return {
    entries: entries.slice(0, 20),
    isLoading,
    isTruncated,
  };
}

function buildTitle(record: FlockRecord): string {
  const type = (record.recordType ?? "").toLowerCase();
  if (type === "daily") {
    const parts: string[] = [];
    if (record.eggsCollected) parts.push(`${record.eggsCollected} eggs`);
    if (record.feedConsumedKg) parts.push(`${record.feedConsumedKg}kg feed`);
    if (parts.length > 0) return `Daily record — ${parts.join(", ")}`;
    return "Daily record submitted";
  }
  if (type === "mortality") return "Mortality recorded";
  if (type === "feed") return "Feed consumption recorded";
  if (type === "weight") return "Weight recorded";
  if (type === "sale") return "Birds sold";
  return "Record submitted";
}

function buildDescription(record: FlockRecord): string | null {
  const type = (record.recordType ?? "").toLowerCase();
  if (type === "mortality" && record.mortalityCount) {
    return `${record.mortalityCount} birds — ${
      record.mortalityReason ?? "cause not specified"
    }`;
  }
  if (type === "weight" && record.averageWeightKg) {
    return `Average ${record.averageWeightKg}kg`;
  }
  if (type === "sale" && record.birdsSold) {
    return `${record.birdsSold} birds sold`;
  }
  return null;
}
