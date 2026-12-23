// …/dispatch/components/dispatch-attention-panel.tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DispatchAttentionRow } from "@/lib/dispatch/insights";
import { PURPOSE_LABEL } from "@/utils/dispatch.utils";

interface Props {
  rows: DispatchAttentionRow[];
  farmId: string;
  onOpen: (dispatchId: string) => void;
}

const DOT = {
  critical: "bg-danger",
  warning: "bg-warning",
  info: "bg-foreground-subtle",
} as const;

export function DispatchAttentionPanel({ rows, farmId, onOpen }: Props) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 3);

  return (
    <Card id="needs-attention" className="scroll-mt-20 gap-0 overflow-hidden p-0">
      <h2 className="border-b border-border px-4 py-3 text-base font-semibold">
        Needs attention{" "}
        <span className="tabular-nums text-foreground-subtle">({rows.length})</span>
      </h2>
      <ul className="divide-y divide-border-subtle">
        {shown.map((row) => (
          <li key={row.dispatchId}>
            <Link
              href={`/dashboard/farms/${farmId}/dispatch/${row.dispatchId}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onOpen(row.dispatchId);
              }}
              className="flex items-center gap-3 px-4 py-3 hover:bg-background-subtle"
            >
              <span className={cn("h-9 w-1 shrink-0 rounded-full", DOT[row.severity])} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {row.recipientName ?? "No recipient"}
                  <span className="ml-2 text-caption font-normal text-foreground-subtle">
                    {row.dispatchNumber}
                  </span>
                </span>
                <span className="block text-xs text-foreground-muted">
                  {row.reasons.map((r) => r.text).join(". ")}
                </span>
              </span>
              <span className="hidden text-caption text-foreground-subtle sm:inline">
                {PURPOSE_LABEL[row.purpose]}
              </span>
              <ChevronRight className="size-4 shrink-0 text-foreground-subtle" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      {rows.length > 3 && (
        <Button
          variant="ghost"
          className="w-full rounded-none border-t border-border"
          onClick={() => setAll(!all)}
        >
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </Button>
      )}
    </Card>
  );
}