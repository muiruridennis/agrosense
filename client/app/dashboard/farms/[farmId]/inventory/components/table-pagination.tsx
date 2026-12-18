"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

interface Props {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  /** Optional noun, defaults to "items" */
  noun?: string;
}

export function TablePagination({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  noun = "items",
}: Props) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = total === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, total);

  // Hide the whole footer when it wouldn't do anything.
  if (total <= pageSize) return null;

  const pageNumbers = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (n) =>
      pageCount <= 5 ||
      n === 1 ||
      n === pageCount ||
      Math.abs(n - currentPage) <= 1,
  );

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-xs text-foreground-muted">
        <span>
          Showing{" "}
          <span className="font-semibold text-foreground">
            {start}–{end}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-foreground">{total}</span> {noun}
        </span>

        <label className="flex items-center gap-1.5">
          <span className="hidden sm:inline">Per page</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => onPageSizeChange(Number(v))}
          >
            <SelectTrigger className="h-8 w-[72px] rounded-md border-border bg-card text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <div className="flex items-center gap-1 self-end sm:self-auto">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="size-9 rounded-md border-border"
        >
          <ChevronLeft className="size-4" />
        </Button>

        {pageNumbers.map((n, index) => {
          const prev = pageNumbers[index - 1];
          const showEllipsis = index > 0 && n - prev > 1;
          return (
            <span key={n} className="contents">
              {showEllipsis && (
                <span className="px-1 text-xs text-foreground-subtle">…</span>
              )}
              <Button
                variant={n === currentPage ? "default" : "outline"}
                size="icon"
                onClick={() => onPageChange(n)}
                aria-label={`Page ${n}`}
                aria-current={n === currentPage ? "page" : undefined}
                className={`size-9 rounded-md ${
                  n === currentPage
                    ? "border-primary bg-primary text-primary-foreground hover:opacity-90"
                    : "border-border"
                }`}
              >
                {n}
              </Button>
            </span>
          );
        })}

        <Button
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={currentPage >= pageCount}
          onClick={() => onPageChange(Math.min(pageCount, currentPage + 1))}
          className="size-9 rounded-md border-border"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

/** Default page-size state helper — keeps the pattern consistent. */
export const DEFAULT_PAGE_SIZE = 25;