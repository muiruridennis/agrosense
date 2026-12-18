// components/farm-records/records-filters.tsx
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RecordStatus, StatusCounts } from "@/types/flock-records";

const STATUS_TABS: { value: RecordStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "flagged", label: "Flagged" },
];

interface RecordsFiltersProps {
  status: RecordStatus | "all";
  counts: StatusCounts;
  totalAll: number;
  flockId: string | undefined;
  houseId: string | undefined;
  from: string | undefined;
  to: string | undefined;
  flockOptions: { id: string; label: string }[];
  houseOptions: { id: string; label: string }[];
  onChange: (patch: {
    status?: RecordStatus | "all";
    flockId?: string;
    houseId?: string;
    from?: string;
    to?: string;
    page?: number;
  }) => void;
}

export function RecordsFilters({
  status,
  counts,
  totalAll,
  flockId,
  houseId,
  from,
  to,
  flockOptions,
  houseOptions,
  onChange,
}: RecordsFiltersProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 border-b pb-2">
        {STATUS_TABS.map((tab) => {
          const count =
            tab.value === "all" ? totalAll : counts[tab.value as RecordStatus];
          const active = status === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange({ status: tab.value, page: 1 })}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {tab.label}
              <span className="ml-1.5 text-xs opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="flock-filter" className="text-xs">Flock</Label>
          <Select
            value={flockId ?? "__all"}
            onValueChange={(v) =>
              onChange({ flockId: v === "__all" ? undefined : v, page: 1 })
            }
          >
            <SelectTrigger id="flock-filter" className="h-9">
              <SelectValue placeholder="All flocks" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All flocks</SelectItem>
              {flockOptions.map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="house-filter" className="text-xs">House</Label>
          <Select
            value={houseId ?? "__all"}
            onValueChange={(v) =>
              onChange({ houseId: v === "__all" ? undefined : v, page: 1 })
            }
          >
            <SelectTrigger id="house-filter" className="h-9">
              <SelectValue placeholder="All houses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All houses</SelectItem>
              {houseOptions.map((o) => (
                <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="from-filter" className="text-xs">From</Label>
          <Input
            id="from-filter"
            type="date"
            value={from ?? ""}
            onChange={(e) => onChange({ from: e.target.value || undefined, page: 1 })}
            className="h-9"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="to-filter" className="text-xs">To</Label>
          <Input
            id="to-filter"
            type="date"
            value={to ?? ""}
            onChange={(e) => onChange({ to: e.target.value || undefined, page: 1 })}
            className="h-9"
          />
        </div>
      </div>
    </div>
  );
}