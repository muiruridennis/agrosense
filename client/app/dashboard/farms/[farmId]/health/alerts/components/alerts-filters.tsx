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
import type { AlertSeverity, AlertStatus } from "@/types/health";

export interface AlertFilterState {
  severity?: AlertSeverity;
  status: AlertStatus | "open";
  flockId?: string;
  includeShadow: boolean;
  search: string;
}

interface AlertsFiltersProps {
  filters: AlertFilterState;
  flocks: Array<{ id: string; displayName: string }>;
  canSeeShadow: boolean;
  onChange: (patch: Partial<AlertFilterState>) => void;
  onClear: () => void;
}

export function AlertsFilters({
  filters,
  flocks,
  canSeeShadow,
  onChange,
  onClear,
}: AlertsFiltersProps) {
  const hasActiveFilters =
    filters.severity !== undefined ||
    filters.status !== "open" ||
    filters.flockId !== undefined ||
    filters.includeShadow ||
    filters.search !== "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Status */}
      <Select
        value={filters.status}
        onValueChange={(v) => onChange({ status: v as AlertStatus | "open" })}
      >
        <SelectTrigger className="h-9 w-[150px] bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="open">Open</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="acknowledged">Acknowledged</SelectItem>
          <SelectItem value="resolved">Resolved</SelectItem>
          <SelectItem value="dismissed">Dismissed</SelectItem>
          <SelectItem value="converted">Converted</SelectItem>
        </SelectContent>
      </Select>

      {/* Severity */}
      <Select
        value={filters.severity ?? "__all"}
        onValueChange={(v) =>
          onChange({ severity: v === "__all" ? undefined : (v as AlertSeverity) })
        }
      >
        <SelectTrigger className="h-9 w-[140px] bg-card">
          <SelectValue placeholder="All severities" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all">All severities</SelectItem>
          <SelectItem value="urgent">Urgent</SelectItem>
          <SelectItem value="warning">Warning</SelectItem>
          <SelectItem value="info">Info</SelectItem>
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
          placeholder="Search by title, flock, or summary..."
          className="h-9 bg-card pl-9"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </div>

      {/* Shadow toggle (manager-only) */}
      {canSeeShadow && (
        <Button
          variant={filters.includeShadow ? "default" : "outline"}
          size="sm"
          className="h-9"
          onClick={() => onChange({ includeShadow: !filters.includeShadow })}
          title="Include shadow alerts (validation only)"
        >
          <span className="text-xs">
            {filters.includeShadow ? "Shadow: on" : "Shadow: off"}
          </span>
        </Button>
      )}

      {/* Clear */}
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