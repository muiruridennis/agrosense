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
import type { IncidentSeverity, IncidentStatus } from "@/types/health";

export interface IncidentFilterState {
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  flockId?: string;
  openOnly: boolean;
  search: string;
}

interface IncidentsFiltersProps {
  filters: IncidentFilterState;
  flocks: Array<{ id: string; displayName: string }>;
  onChange: (patch: Partial<IncidentFilterState>) => void;
  onClear: () => void;
}

export function IncidentsFilters({
  filters,
  flocks,
  onChange,
  onClear,
}: IncidentsFiltersProps) {
  const hasActiveFilters =
    filters.status !== undefined ||
    filters.severity !== undefined ||
    filters.flockId !== undefined ||
    !filters.openOnly ||
    filters.search !== "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Open toggle */}
      <Button
        variant={filters.openOnly ? "default" : "outline"}
        size="sm"
        className="h-9"
        onClick={() => onChange({ openOnly: !filters.openOnly })}
      >
        {filters.openOnly ? "Open only" : "All incidents"}
      </Button>

      {/* Status */}
      <Select
        value={filters.status ?? "__all"}
        onValueChange={(v) =>
          onChange({
            status: v === "__all" ? undefined : (v as IncidentStatus),
          })
        }
      >
        <SelectTrigger className="h-9 w-[160px] bg-card">
          <SelectValue placeholder="Any status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all">Any status</SelectItem>
          <SelectItem value="suspected">Suspected</SelectItem>
          <SelectItem value="investigating">Investigating</SelectItem>
          <SelectItem value="confirmed">Confirmed</SelectItem>
          <SelectItem value="ruled_out">Ruled out</SelectItem>
          <SelectItem value="treating">Treating</SelectItem>
          <SelectItem value="recovering">Recovering</SelectItem>
          <SelectItem value="closed">Closed</SelectItem>
        </SelectContent>
      </Select>

      {/* Severity */}
      <Select
        value={filters.severity ?? "__all"}
        onValueChange={(v) =>
          onChange({
            severity: v === "__all" ? undefined : (v as IncidentSeverity),
          })
        }
      >
        <SelectTrigger className="h-9 w-[140px] bg-card">
          <SelectValue placeholder="Any severity" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all">Any severity</SelectItem>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="moderate">Moderate</SelectItem>
          <SelectItem value="low">Low</SelectItem>
        </SelectContent>
      </Select>

      {/* Flock */}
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

      {/* Search */}
      <div className="relative min-w-[200px] flex-1">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by title or flock..."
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