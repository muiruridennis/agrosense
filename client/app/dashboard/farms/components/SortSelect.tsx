// app/dashboard/farms/components/SortSelect.tsx
"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FarmSort } from "./FarmsPage";

interface Props {
  value: FarmSort;
  onChange: (v: FarmSort) => void;
}

const OPTIONS: Array<{ value: FarmSort; label: string; hint: string }> = [
  { value: "name", label: "Name", hint: "Alphabetical" },
  { value: "birds", label: "Birds", hint: "Total count" },
  { value: "performance", label: "Performance", hint: "Lowest first" },
  { value: "attention", label: "Actions", hint: "Most urgent" },
];

export function SortSelect({ value, onChange }: Props) {
  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];

  return (
    <Select value={value} onValueChange={(v) => onChange(v as FarmSort)}>
      <SelectTrigger
        className={cn(
          "h-9 w-auto gap-2 rounded-lg border-input bg-card px-3 text-xs",
          "focus:ring-2 focus:ring-ring/30",
        )}
      >
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-foreground-subtle" />
          <span className="text-foreground-subtle">Sort:</span>
          <SelectValue>
            <span className="font-medium text-foreground">
              {current.label}
            </span>
          </SelectValue>
        </div>
      </SelectTrigger>

      <SelectContent align="end" className="min-w-[180px]">
        {OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={opt.value} className="py-2">
            <div className="flex w-full items-center justify-between gap-3">
              <span className="text-xs font-medium text-foreground">
                {opt.label}
              </span>
              <span className="text-[10px] text-foreground-subtle">
                {opt.hint}
              </span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}