// app/dashboard/farms/[farmId]/flocks/components/records/RecordsPagination.tsx
"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  meta: { page: number; limit: number; total: number; totalPages: number };
  onPageChange: (page: number) => void;
  onJumpToLatest: () => void;
}

export function RecordsPagination({ meta, onPageChange, onJumpToLatest }: Props) {
  if (meta.totalPages <= 1) return null;

  const start = (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2 text-[11.5px]">
      <span className="text-foreground-subtle">
        Showing{" "}
        <span className="font-medium text-foreground">
          {start}–{end}
        </span>{" "}
        of{" "}
        <span className="font-medium text-foreground">{meta.total}</span> ·
        Page{" "}
        <span className="font-medium text-foreground">{meta.page}</span> of{" "}
        {meta.totalPages}
      </span>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          className="h-7 gap-1 px-2 text-[11px]"
        >
          <ChevronLeft className="h-3 w-3" /> Prev
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
          className="h-7 gap-1 px-2 text-[11px]"
        >
          Next <ChevronRight className="h-3 w-3" />
        </Button>
        {meta.page !== 1 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onJumpToLatest}
            className="h-7 px-2 text-[11px]"
          >
            Latest
          </Button>
        )}
      </div>
    </div>
  );
}