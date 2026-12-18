// components/farm-records/records-pagination.tsx
"use client";

import { Button } from "@/components/ui/button";
import type { RecordsPageMeta } from "@/types/flock-records";

interface RecordsPaginationProps {
  meta: RecordsPageMeta;
  onPageChange: (page: number) => void;
}

export function RecordsPagination({ meta, onPageChange }: RecordsPaginationProps) {
  if (meta.totalPages <= 1) return null;

  const start = (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <p className="text-xs text-muted-foreground">
        Showing {start}–{end} of {meta.total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(meta.page - 1)}
          disabled={meta.page <= 1}
        >
          Previous
        </Button>
        <span className="text-xs text-muted-foreground">
          Page {meta.page} of {meta.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(meta.page + 1)}
          disabled={meta.page >= meta.totalPages}
        >
          Next
        </Button>
      </div>
    </div>
  );
}