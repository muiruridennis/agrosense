// app/dashboard/farms/[farmId]/flocks/components/records/useRecordsUrlState.ts
//
// The records tab keeps its view in the URL so it survives a refresh, can be
// shared, and works with the back button:
//
//   ?tab=records&status=flagged&range=30d&page=2&size=25&before=2026-11-30&record=<id>
//
// Defaults are omitted from the URL to keep it short.
"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { isStrictDay } from "@/lib/flock-records/dates";
import type { RecordStatus } from "@/types/flock-records";

export type StatusFilter = "all" | RecordStatus;
export type RangeFilter = "today" | "7d" | "30d" | "all";

export const PAGE_SIZES = [10, 25, 50, 100] as const;

const STATUSES: readonly StatusFilter[] = [
  "all",
  "draft",
  "submitted",
  "approved",
  "flagged",
];
const RANGES: readonly RangeFilter[] = ["today", "7d", "30d", "all"];

export const URL_DEFAULTS = {
  status: "all" as StatusFilter,
  range: "7d" as RangeFilter,
  page: 1,
  size: 25,
};

export interface RecordsUrlState {
  status: StatusFilter;
  range: RangeFilter;
  page: number;
  size: number;
  /** Only records dated on or before this day (the "jump to date" anchor). */
  before: string | null;
  /** Record id open in the detail dialog. */
  record: string | null;
}

interface UpdateOptions {
  /** Add a history entry (page changes, opening a record). Default: replace. */
  push?: boolean;
}

export function useRecordsUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  const state = useMemo<RecordsUrlState>(() => {
    const p = new URLSearchParams(query);

    const status = p.get("status") as StatusFilter | null;
    const range = p.get("range") as RangeFilter | null;
    const page = Number(p.get("page"));
    const size = Number(p.get("size"));
    const before = p.get("before");

    return {
      status: status && STATUSES.includes(status) ? status : URL_DEFAULTS.status,
      range: range && RANGES.includes(range) ? range : URL_DEFAULTS.range,
      page: Number.isInteger(page) && page >= 1 ? page : URL_DEFAULTS.page,
      size: (PAGE_SIZES as readonly number[]).includes(size)
        ? size
        : URL_DEFAULTS.size,
      before: before && isStrictDay(before) ? before : null,
      record: p.get("record") || null,
    };
  }, [query]);

  const update = useCallback(
    (patch: Partial<RecordsUrlState>, options: UpdateOptions = {}) => {
      const next = new URLSearchParams(query);

      const put = (key: string, value: string | number | null, def?: unknown) => {
        if (value === null || value === undefined || value === def) next.delete(key);
        else next.set(key, String(value));
      };

      if ("status" in patch) put("status", patch.status ?? null, URL_DEFAULTS.status);
      if ("range" in patch) put("range", patch.range ?? null, URL_DEFAULTS.range);
      if ("size" in patch) put("size", patch.size ?? null, URL_DEFAULTS.size);
      if ("before" in patch) put("before", patch.before ?? null);
      if ("record" in patch) put("record", patch.record ?? null);

      // Changing what is listed starts again from the first page.
      const refilters =
        "status" in patch || "range" in patch || "size" in patch || "before" in patch;
      if ("page" in patch) put("page", patch.page ?? null, URL_DEFAULTS.page);
      else if (refilters) next.delete("page");

      const qs = next.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (options.push) router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    },
    [pathname, query, router],
  );

  return { state, update };
}