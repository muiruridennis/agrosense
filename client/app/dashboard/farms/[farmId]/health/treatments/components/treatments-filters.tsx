"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TreatmentStatus } from "@/types/health";

export interface TreatmentFilterState {
  status?: TreatmentStatus;
  flockId?: string;
  search: string;
}

interface TreatmentsFiltersProps {
  filters: TreatmentFilterState;
  flocks: Array<{ id: string; displayName: string }>;
  onChange: (patch: Partial<TreatmentFilterState>) => void;
  onClear: () => void;
}

export function TreatmentsFilters({
  filters,
  flocks,
  onChange,
  onClear,
}: TreatmentsFiltersProps) {
  const hasActiveFilters =
    filters.status !== undefined ||
    filters.flockId !== undefined ||
    filters.search !== "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={filters.status ?? "__all"}
        onValueChange={(v) =>
          onChange({
            status: v === "__all" ? undefined : (v as TreatmentStatus),
          })
        }
      >
        <SelectTrigger className="h-9 w-[160px] bg-card">
          <SelectValue placeholder="Any status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all">Any status</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="completed">Completed</SelectItem>
          <SelectItem value="stopped">Stopped</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={filters.flockId ?? "__all"}
        onValueChange={(v) =>
          onChange({ flockId: v === "__all" ? undefined : v })
        }
      >
        <SelectTrigger className="h-9 w-[180px] bg-card">
          <SelectValue placeholder="All flocks" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all">All flocks</SelectItem>
          {flocks.map((f) => (
            <SelectItem key={f.id} value={f.id}>
              {f.displayName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="relative min-w-[200px] flex-1">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by product or prescriber..."
          className="h-9 bg-card pl-9"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </div>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="h-9 text-muted-foreground"
        >
          <X className="mr-1 h-3.5 w-3.5" />
          Clear
        </Button>
      )}
    </div>
  );
}