// …/inventory/usage/use-usage-filters.ts
// The report's filters live in the URL, so a view can be shared and survives a refresh.
"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  applyFilterPatch,
  parseUsageFilters,
  serializeUsageFilters,
  USAGE_DEFAULTS,
  type UsageFilters,
} from "@/lib/inventory/usage";

export function useUsageFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams().toString();

  const filters = useMemo(() => parseUsageFilters(new URLSearchParams(query)), [query]);

  const go = useCallback(
    (next: UsageFilters, push = false) => {
      const qs = serializeUsageFilters(next);
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (push) router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    },
    [pathname, router],
  );

  const update = useCallback(
    (patch: Partial<UsageFilters>, options: { push?: boolean } = {}) =>
      go(applyFilterPatch(filters, patch), options.push),
    [filters, go],
  );

  /** Back to the default view (30 days, nothing filtered). */
  const reset = useCallback(() => go({ ...USAGE_DEFAULTS }), [go]);

  return { filters, update, reset };
}