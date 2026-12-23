// lib/inventory/flock-label.ts
//
// Flocks are often unnamed, and the picker used to fall back to the first
// eight characters of the id. Name if there is one, otherwise "Layers · Isa Brown".
"use client";

import { useMemo } from "react";
import { useFarmFlocks } from "@/lib/hooks/usePoultry";

interface FlockLike {
  id: string;
  name?: string | null;
  type?: string;
  breed?: string;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function flockLabel(f: FlockLike): string {
  const name = f.name?.trim();
  if (name) return name;
  const parts = [
    f.type && f.type !== "unknown" ? cap(f.type) : "Flock",
    f.breed,
  ].filter(Boolean);
  return parts.join(" · ");
}

/** id → label for every flock on the farm (any status), for the usage ledger. */
export function useFlockLabels(farmId: string) {
  const query = useFarmFlocks(farmId);
  const labels = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of (query.data ?? []) as FlockLike[])
      map.set(f.id, flockLabel(f));
    return map;
  }, [query.data]);
  return { labels, isLoading: query.isLoading };
}
